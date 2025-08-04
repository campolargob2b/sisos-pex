import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export default function RelatorioComissao() {
  const [ordens, setOrdens] = useState([]);
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMecanico, setSelectedMecanico] = useState('all');
  const [totalMaoDeObra, setTotalMaoDeObra] = useState(0);
  const [totalComissao, setTotalComissao] = useState(0);

  const reportRef = useRef();

  useEffect(() => {
    const fetchMecanicos = async () => {
      try {
        const mecanicosSnapshot = await getDocs(collection(db, 'mecanicos'));
        const mecanicosData = mecanicosSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setMecanicos(mecanicosData);
      } catch (error) {
        console.error("Erro ao buscar mecânicos:", error);
      }
    };
    fetchMecanicos();
  }, []);

  const fetchRelatorioData = async () => {
    if (!startDate || !endDate) {
      alert("Por favor, selecione um período de data.");
      return;
    }
    setLoading(true);
    try {
      const start = new Date(`${startDate}T00:00:00.000Z`);
      const end = new Date(`${endDate}T23:59:59.999Z`);

      const ordensQuery = query(
        collection(db, 'ordens'),
        where('dataFechamento', '>=', start),
        where('dataFechamento', '<=', end),
        orderBy('dataFechamento', 'asc')
      );

      const querySnapshot = await getDocs(ordensQuery);
      const mecanicosMap = new Map(mecanicos.map(m => [m.id, m]));

      let allOrdensExpanded = [];
      querySnapshot.docs.forEach(doc => {
        const data = doc.data();
        const { mecanicosIds, valorMaoObra } = data;

        if (!mecanicosIds || mecanicosIds.length === 0) {
          return;
        }

        const valorRateado = valorMaoObra / mecanicosIds.length;

        mecanicosIds.forEach(mecanicoId => {
          const mecanico = mecanicosMap.get(mecanicoId);
          if (!mecanico) return; 

          const comissaoPercentual = mecanico.porcentagemComissao || 0;
          const valorComissao = valorRateado * (comissaoPercentual / 100);

          allOrdensExpanded.push({
            ...data,
            id: `${doc.id}-${mecanicoId}`,
            mecanicoId: mecanicoId,
            mecanicoNome: mecanico.nome || 'Desconhecido',
            valorMaoObra: valorRateado,
            dataFechamento: data.dataFechamento.toDate ? data.dataFechamento.toDate() : new Date(data.dataFechamento),
            comissaoPercentual,
            valorComissao,
          });
        });
      });

      const filteredOrdens = selectedMecanico === 'all'
        ? allOrdensExpanded
        : allOrdensExpanded.filter(ordem => ordem.mecanicoId === selectedMecanico);

      setOrdens(filteredOrdens);

      const totalMao = filteredOrdens.reduce((acc, ordem) => acc + (ordem.valorMaoObra || 0), 0);
      const totalCom = filteredOrdens.reduce((acc, ordem) => acc + (ordem.valorComissao || 0), 0);
      
      setTotalMaoDeObra(totalMao);
      setTotalComissao(totalCom);

    } catch (error) {
      console.error("Erro ao buscar dados do relatório:", error);
      alert("Falha ao buscar dados. Verifique o console para mais detalhes.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    const dataToExport = ordens.map(ordem => ({
      'Número OS': ordem.numero,
            'Data Fechamento': format(new Date(ordem.dataFechamento.getTime() + ordem.dataFechamento.getTimezoneOffset() * 60000), 'dd/MM/yyyy'),
      'Mecânico': ordem.mecanicoNome,
      'Valor Mão de Obra (R$)': ordem.valorMaoObra.toFixed(2),
      'Comissão (%)': ordem.comissaoPercentual,
      'Valor Comissão (R$)': ordem.valorComissao.toFixed(2)
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "RelatorioComissao");
    XLSX.writeFile(workbook, "Relatorio_Comissao.xlsx");
  };

  const handlePrint = () => {
    const printContent = reportRef.current.innerHTML;
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write('<html><head><title>Imprimir Relatório</title>');
    printWindow.document.write('<link rel="stylesheet" href="/src/index.css" type="text/css" />');
    printWindow.document.write('</head><body>');
    printWindow.document.write(printContent);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    setTimeout(() => {
        printWindow.print();
        printWindow.close();
    }, 500);
  };
  
  const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  const chartData = ordens.map(ordem => ({
      name: ordem.mecanicoNome,
      Comissão: ordem.valorComissao
  })).reduce((acc, current) => {
      const existing = acc.find(item => item.name === current.name);
      if (existing) {
          existing.Comissão += current.Comissão;
      } else {
          acc.push(current);
      }
      return acc;
  }, []);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Relatório de Comissão de Mecânicos</h1>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">Data Início</label>
            <Input type="date" id="startDate" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">Data Fim</label>
            <Input type="date" id="endDate" value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label htmlFor="mecanico" className="block text-sm font-medium text-gray-700">Mecânico</label>
            <Select value={selectedMecanico} onValueChange={setSelectedMecanico}>
              <SelectTrigger className="mt-1 w-[200px]">
                <SelectValue placeholder="Selecione um mecânico" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os mecânicos</SelectItem>
                {mecanicos.map(mecanico => (
                  <SelectItem key={mecanico.id} value={mecanico.id}>{mecanico.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={fetchRelatorioData} disabled={loading}>
            {loading ? 'Buscando...' : 'Gerar Relatório'}
          </Button>
        </div>
      </div>

      {ordens.length > 0 && (
        <div>
          <div className="flex justify-end gap-2 mb-4">
              <Button onClick={handleExportExcel} variant="outline">Exportar para Excel</Button>
              <Button onClick={handlePrint} variant="outline">Imprimir / PDF</Button>
          </div>
          <div ref={reportRef} className="p-4 bg-white rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4 text-center">Relatório de Comissão</h2>
            <p className="text-center mb-4">Período de {startDate && format(new Date(`${startDate}T00:00:00Z`), 'dd/MM/yyyy')} a {endDate && format(new Date(`${endDate}T23:59:59Z`), 'dd/MM/yyyy')}</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-center">
                <div className="p-4 bg-orange-100 rounded-lg">
                    <h3 className="text-lg font-semibold text-orange-800">Total Mão de Obra</h3>
                    <p className="text-2xl font-bold text-orange-900">{formatCurrency(totalMaoDeObra)}</p>
                </div>
                <div className="p-4 bg-teal-100 rounded-lg">
                    <h3 className="text-lg font-semibold text-teal-800">Total Comissão</h3>
                    <p className="text-2xl font-bold text-teal-900">{formatCurrency(totalComissao)}</p>
                </div>
            </div>

            <div className="mb-8">
                <h3 className="text-lg font-semibold mb-2 text-gray-700">Comissão por Mecânico</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis tickFormatter={formatCurrency} />
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                        <Legend />
                        <Bar dataKey="Comissão" fill="#82ca9d" />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div>
                <h3 className="text-lg font-semibold mb-2 text-gray-700">Detalhes da Comissão</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">OS</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mecânico</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Mão de Obra</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Comissão (%)</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Valor Comissão</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {ordens.map(ordem => (
                                <tr key={ordem.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ordem.numero}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{format(new Date(ordem.dataFechamento.getTime() + ordem.dataFechamento.getTimezoneOffset() * 60000), 'dd/MM/yyyy')}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ordem.mecanicoNome}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{formatCurrency(ordem.valorMaoObra)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{ordem.comissaoPercentual}%</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700 text-right">{formatCurrency(ordem.valorComissao)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
          </div>
        </div>
      )}
      {ordens.length === 0 && !loading && (
        <div className="text-center py-12">
            <p className="text-gray-500">Nenhum dado para exibir. Selecione um período e gere o relatório.</p>
        </div>
      )}
    </div>
  );
}