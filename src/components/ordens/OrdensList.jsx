import React, { useState, useEffect, useRef, useMemo } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, writeBatch, query, orderBy, limit, startAfter, where, startAt } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Plus, Edit, Trash2, Calendar, DollarSign, Upload, ArrowUpDown, Search } from 'lucide-react';
import Select from 'react-select';
import * as XLSX from 'xlsx';
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLink } from '../ui/pagination';

export default function OrdensList() {
  const [ordens, setOrdens] = useState([]);
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingOrdem, setEditingOrdem] = useState(null);
  const [formData, setFormData] = useState({
    numero: '',
    dataFechamento: '',
    valorPecas: '',
    valorMaoObra: '',
    mecanicosIds: [],
    observacao: ''
  });
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'dataFechamento', direction: 'descending' });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [lastVisible, setLastVisible] = useState(null);
  const [firstVisible, setFirstVisible] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const [allOrdens, setAllOrdens] = useState([]);
  const [filteredOrdens, setFilteredOrdens] = useState([]);

  useEffect(() => {
    fetchOrdens();
  }, []);

  useEffect(() => {
    const lowercasedFilter = searchTerm.toLowerCase();
    const filteredData = allOrdens.filter(item =>
      (item.numero?.toString().toLowerCase().includes(lowercasedFilter) || 
       item.mecanicoNome?.toLowerCase().includes(lowercasedFilter) || 
       item.observacao?.toLowerCase().includes(lowercasedFilter))
    );

    const sortedData = filteredData.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
            return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
            return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
    });

    setFilteredOrdens(sortedData);
    setCurrentPage(1);
  }, [searchTerm, allOrdens, sortConfig]);

  const paginatedOrdens = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredOrdens.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredOrdens, currentPage, itemsPerPage]);

  const fetchOrdens = async () => {
    setIsFetching(true);
    setLoading(true);

    try {
      // Busca mecânicos primeiro para ter o mapa de nomes
      const mecanicosSnapshot = await getDocs(collection(db, 'mecanicos'));
      const mecanicosData = mecanicosSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMecanicos(mecanicosData);
      const mecanicosMap = new Map(mecanicosData.map(m => [m.id, m.nome]));

      // Busca as ordens
      const ordensQueryRef = query(collection(db, 'ordens'), orderBy(sortConfig.key, sortConfig.direction === 'descending' ? 'desc' : 'asc'));
      const documentSnapshots = await getDocs(ordensQueryRef);
      
      // Mapeia os nomes dos mecânicos para cada ordem
      const ordensData = documentSnapshots.docs.map(doc => {
        const ordem = {
          id: doc.id,
          ...doc.data()
        };
        if (ordem.mecanicosIds) {
          ordem.mecanicoNome = ordem.mecanicosIds
            .map(id => mecanicosMap.get(id))
            .filter(Boolean) // Remove nomes não encontrados (caso um mecânico seja excluído)
            .join(' + ');
        }
        return ordem;
      });

      setAllOrdens(ordensData);

    } catch (error) {
      console.error('Erro ao buscar dados:', error);
      setError("Falha ao carregar as ordens de serviço. Tente atualizar a página.");
    } finally {
      setLoading(false);
      setIsFetching(false);
    }
  };

  const handleFileImport = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        const ordensToUpdate = new Map();
        const ordensToCreate = [];
        const mecanicosToCreate = new Map();

        for (const row of json.slice(1)) {
          if (!row || !row[0] || !row[5]) {
            continue;
          }

          const dataFechamentoValue = row[0];
          let dataFechamento;
          if (typeof dataFechamentoValue === 'number') {
            // Trata data do Excel (número de dias desde 1900)
            const excelEpoch = new Date(Date.UTC(1899, 11, 30));
            const utcDate = new Date(excelEpoch.getTime() + dataFechamentoValue * 24 * 60 * 60 * 1000);
            dataFechamento = utcDate;
          } else if (typeof dataFechamentoValue === 'string') {
            // Trata data como string (DD/MM/YYYY)
            const parts = dataFechamentoValue.split('/');
            if (parts.length === 3) {
              const [day, month, year] = parts;
              dataFechamento = new Date(Date.UTC(year, month - 1, day));
            } else {
                dataFechamento = new Date(dataFechamentoValue + 'T00:00:00.000Z');
            }
          }

          if (!dataFechamento || isNaN(dataFechamento.getTime())) {
            continue;
          }

          const numero = row[1] ? row[1].toString() : null;
          if (!numero) continue;

          const valorPecas = parseFloat(row[2] || 0);
          const valorMaoObra = parseFloat(row[3] || 0);
          const valorTotal = valorPecas + valorMaoObra;
          const mecanicosNomes = row[5].toString().split('+').map(name => name.trim());
          const mecanicosIds = [];

          for (const nome of mecanicosNomes) {
            let mecanico = mecanicos.find(m => m.nome.toLowerCase() === nome.toLowerCase());
            if (mecanico) {
              mecanicosIds.push(mecanico.id);
            } else {
              if (!mecanicosToCreate.has(nome.toLowerCase())) {
                const newMecanicoRef = doc(collection(db, 'mecanicos'));
                const newMecanico = {
                  id: newMecanicoRef.id,
                  nome: nome,
                  numero: Math.floor(1000 + Math.random() * 9000),
                  criadoEm: new Date(),
                  atualizadoEm: new Date()
                };
                mecanicosToCreate.set(nome.toLowerCase(), newMecanico);
                mecanicosIds.push(newMecanico.id);
              } else {
                mecanicosIds.push(mecanicosToCreate.get(nome.toLowerCase()).id);
              }
            }
          }

          const ordemData = {
            numero: numero,
            dataFechamento: dataFechamento,
            valorPecas: valorPecas,
            valorMaoObra: valorMaoObra,
            valorTotal,
            mecanicosIds: mecanicosIds,
            observacao: row[6] || '',
            atualizadoEm: new Date()
          };

          const existingOrdemQuery = query(collection(db, 'ordens'), where('numero', '==', numero));
          const existingOrdemSnapshot = await getDocs(existingOrdemQuery);

          if (!existingOrdemSnapshot.empty) {
            const existingOrdemDoc = existingOrdemSnapshot.docs[0];
            ordensToUpdate.set(existingOrdemDoc.id, { ...existingOrdemDoc.data(), ...ordemData });
          } else {
            ordensToCreate.push({ ...ordemData, criadoEm: new Date() });
          }
        }

        if (mecanicosToCreate.size > 0 || ordensToCreate.length > 0 || ordensToUpdate.size > 0) {
          const batch = writeBatch(db);
          mecanicosToCreate.forEach(mecanico => {
            const docRef = doc(db, 'mecanicos', mecanico.id);
            batch.set(docRef, mecanico);
          });
          ordensToCreate.forEach(ordem => {
            const docRef = doc(collection(db, 'ordens'));
            batch.set(docRef, ordem);
          });
          ordensToUpdate.forEach((ordem, id) => {
            const docRef = doc(db, 'ordens', id);
            batch.update(docRef, ordem);
          });
          await batch.commit();
          fetchOrdens();
        }

      } catch (error) {
        console.error("Erro ao importar arquivo:", error);
        setError("Ocorreu um erro ao importar o arquivo. Verifique o formato e tente novamente.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const valorPecas = parseFloat(formData.valorPecas);
    if (isNaN(valorPecas) || valorPecas < 0) {
        setError("Valor de peças inválido.");
        return;
    }

    const valorMaoObra = parseFloat(formData.valorMaoObra);
    if (isNaN(valorMaoObra) || valorMaoObra < 0) {
        setError("Valor de mão de obra inválido.");
        return;
    }

    if (!formData.mecanicosIds || formData.mecanicosIds.length === 0) {
        setError("Selecione pelo menos um mecânico.");
        return;
    }
    
    try {
      const valorTotal = valorPecas + valorMaoObra;

      const dataFechamento = formData.dataFechamento
        ? new Date(formData.dataFechamento + 'T00:00:00.000Z')
        : null;

      const ordemData = {
        numero: formData.numero,
        dataFechamento: dataFechamento,
        valorPecas: valorPecas,
        valorMaoObra: valorMaoObra,
        valorTotal,
        mecanicosIds: formData.mecanicosIds,
        observacao: formData.observacao,
        atualizadoEm: new Date()
      };

      if (editingOrdem) {
        await updateDoc(doc(db, 'ordens', editingOrdem.id), ordemData);
      } else {
        const q = query(collection(db, 'ordens'), where('numero', '==', formData.numero));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          setError('Já existe uma ordem de serviço com este número.');
          return;
        }
        await addDoc(collection(db, 'ordens'), {
          ...ordemData,
          criadoEm: new Date()
        });
      }

      resetForm();
      fetchOrdens();
    } catch (error) {
      console.error('Erro ao salvar ordem:', error);
      setError("Ocorreu um erro ao salvar a ordem. Tente novamente.");
    }
  };

  const handleEdit = (ordem) => {
    setEditingOrdem(ordem);
    setFormData({
      numero: ordem.numero,
      dataFechamento: ordem.dataFechamento?.toDate?.().toISOString().split('T')[0] || '',
      valorPecas: ordem.valorPecas.toString(),
      valorMaoObra: ordem.valorMaoObra.toString(),
      mecanicosIds: ordem.mecanicosIds || [],
      observacao: ordem.observacao || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir esta ordem de serviço?')) {
      try {
        await deleteDoc(doc(db, 'ordens', id));
        fetchOrdens();
      } catch (error) {
        console.error('Erro ao excluir ordem:', error);
        setError("Ocorreu um erro ao excluir a ordem de serviço. Tente novamente.");
      }
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingOrdem(null);
    setFormData({
      numero: '',
      dataFechamento: '',
      valorPecas: '',
      valorMaoObra: '',
      mecanicosIds: [],
      observacao: ''
    });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (date) => {
    if (!date) return 'Não informado';
    const dateObj = date.toDate ? date.toDate() : new Date(date);
    if (isNaN(dateObj.getTime())) return 'Data inválida';
    return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(dateObj);
  };

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
    setLastVisible(null);
    setFirstVisible(null);
    setHasMore(true);
    setHasPrevious(false);
    fetchOrdens();
  };

  const getSortIndicator = (key) => {
    if (sortConfig.key === key) {
      return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
    }
    return null;
  };

  const handlePageChange = (direction) => {
    if (direction === 'next') {
      setCurrentPage(prev => prev + 1);
      fetchOrdens('next');
    } else if (direction === 'prev') {
      setCurrentPage(prev => prev - 1);
      fetchOrdens('prev');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Carregando ordens de serviço...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Ordens de Serviço</h1>
        <div className="flex items-center space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileImport}
            className="hidden"
            accept=".xlsx, .xls"
          />
          <button
            onClick={() => fileInputRef.current.click()}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
          >
            <Upload className="mr-2 h-4 w-4" />
            Importar
          </button>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingOrdem(null);
              setFormData({
                numero: '',
                dataFechamento: '',
                valorPecas: '',
                valorMaoObra: '',
                mecanicosIds: [],
                observacao: ''
              });
            }}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Nova Ordem
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            {editingOrdem ? 'Editar Ordem de Serviço' : 'Nova Ordem de Serviço'}
          </h2>
          {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Número da OS</label>
                <input
                  type="text"
                  required
                  value={formData.numero}
                  onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Data de Fechamento</label>
                <input
                  type="date"
                  value={formData.dataFechamento}
                  onChange={(e) => setFormData({ ...formData, dataFechamento: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Valor de Peças (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.valorPecas}
                  onChange={(e) => setFormData({ ...formData, valorPecas: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Valor de Mão de Obra (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.valorMaoObra}
                  onChange={(e) => setFormData({ ...formData, valorMaoObra: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Mecânicos Responsáveis</label>
                <Select
                  isMulti
                  options={mecanicos.map(m => ({ value: m.id, label: `${m.numero} - ${m.nome}` }))}
                  value={mecanicos.filter(m => formData.mecanicosIds.includes(m.id)).map(m => ({ value: m.id, label: `${m.numero} - ${m.nome}` }))}
                  onChange={(selectedOptions) => setFormData({ ...formData, mecanicosIds: selectedOptions.map(o => o.value) })}
                  className="mt-1 block w-full"
                  classNamePrefix="select"
                  placeholder="Selecione os mecânicos"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700">Observação</label>
                <textarea
                  value={formData.observacao}
                  onChange={(e) => setFormData({ ...formData, observacao: e.target.value })}
                  rows={3}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                {editingOrdem ? 'Atualizar' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <div className="p-4">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="Pesquisar por OS, mecânico, observação..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full"
                />
            </div>
        </div>
        <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
                <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <button onClick={() => requestSort('numero')} className="flex items-center">
                            OS
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                            {getSortIndicator('numero')}
                        </button>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Mecânico
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Observação
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <button onClick={() => requestSort('dataFechamento')} className="flex items-center">
                            Data Fechamento
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                            {getSortIndicator('dataFechamento')}
                        </button>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <button onClick={() => requestSort('valorTotal')} className="flex items-center">
                            Valor Total
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                            {getSortIndicator('valorTotal')}
                        </button>
                    </th>
                    <th scope="col" className="relative px-6 py-3">
                        <span className="sr-only">Ações</span>
                    </th>
                </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
                {paginatedOrdens.map((ordem) => (
                    <tr key={ordem.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ordem.numero}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ordem.mecanicoNome}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 truncate max-w-xs">{ordem.observacao}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(ordem.dataFechamento)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatCurrency(ordem.valorTotal)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                                onClick={() => handleEdit(ordem)}
                                className="text-blue-600 hover:text-blue-900 mr-4"
                            >
                                <Edit className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => handleDelete(ordem.id)}
                                className="text-red-600 hover:text-red-900"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
        <div className="p-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(prev => Math.max(prev - 1, 1));
                  }}
                  disabled={currentPage === 1}
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(prev => (prev * itemsPerPage < filteredOrdens.length ? prev + 1 : prev));
                  }}
                  disabled={currentPage * itemsPerPage >= filteredOrdens.length}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
        {filteredOrdens.length === 0 && !loading && (
          <div className="text-center py-12">
            <div className="text-gray-500">Nenhuma ordem de serviço encontrada</div>
          </div>
        )}
      </div>
    </div>
  );
}