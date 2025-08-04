import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Plus, Edit, Trash2, Phone } from 'lucide-react';

export default function MecanicosList() {
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMecanico, setEditingMecanico] = useState(null);
  const [formData, setFormData] = useState({
    numero: '',
    nome: '',
    porcentagemComissao: ''
  });
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMecanicos();
  }, []);

  const fetchMecanicos = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'mecanicos'));
      const mecanicosData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMecanicos(mecanicosData);
    } catch (error) {
      console.error('Erro ao buscar mecânicos:', error);
      setError("Falha ao carregar os mecânicos. Tente atualizar a página.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numero = parseInt(formData.numero);
    if (isNaN(numero)) {
        setError("Número do mecânico inválido.");
        return;
    }

    const comissao = parseFloat(formData.porcentagemComissao);
    if (isNaN(comissao) || comissao < 0 || comissao > 100) {
        setError("A porcentagem de comissão deve ser entre 0 e 100.");
        return;
    }

    const isNumeroDuplicate = mecanicos.some(m => m.numero === numero && m.id !== editingMecanico?.id);
    if (isNumeroDuplicate) {
        setError("O número do mecânico já está em uso.");
        return;
    }
    
    try {
      const mecanicoData = {
        numero: numero,
        nome: formData.nome,
        porcentagemComissao: comissao,
        atualizadoEm: new Date()
      };

      if (editingMecanico) {
        await updateDoc(doc(db, 'mecanicos', editingMecanico.id), mecanicoData);
      } else {
        await addDoc(collection(db, 'mecanicos'), {
          ...mecanicoData,
          criadoEm: new Date()
        });
      }

      setFormData({ numero: '', nome: '', telefone: '', porcentagemComissao: '' });
      setShowForm(false);
      setEditingMecanico(null);
      fetchMecanicos();
    } catch (error) {
      console.error('Erro ao salvar mecânico:', error);
      setError("Ocorreu um erro ao salvar o mecânico. Tente novamente.");
    }
  };

  const handleEdit = (mecanico) => {
    setEditingMecanico(mecanico);
    setFormData({
      numero: mecanico.numero?.toString() || '',
      nome: mecanico.nome || '',
      porcentagemComissao: mecanico.porcentagemComissao?.toString() || '0'
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este mecânico?')) {
      try {
        await deleteDoc(doc(db, 'mecanicos', id));
        fetchMecanicos();
      } catch (error) {
        console.error('Erro ao excluir mecânico:', error);
        setError("Ocorreu um erro ao excluir o mecânico. Tente novamente.");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Carregando mecânicos...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Mecânicos</h1>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingMecanico(null);
            setFormData({ numero: '', nome: '', porcentagemComissao: '' });
          }}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="mr-2 h-4 w-4" />
          Novo Mecânico
        </button>
      </div>

      {showForm && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            {editingMecanico ? 'Editar Mecânico' : 'Novo Mecânico'}
          </h2>
          {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Número</label>
                <input
                  type="number"
                  required
                  value={formData.numero}
                  onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Nome</label>
                <input
                  type="text"
                  required
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Porcentagem de Comissão (%)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.porcentagemComissao}
                  onChange={(e) => setFormData({ ...formData, porcentagemComissao: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingMecanico(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                {editingMecanico ? 'Atualizar' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {mecanicos.map((mecanico) => (
            <li key={mecanico.id}>
              <div className="px-4 py-4 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
                      <span className="text-white font-medium">
                        {mecanico.numero}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {mecanico.nome}
                    </div>
                    
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-sm text-gray-900">
                    Comissão: {mecanico.porcentagemComissao}%
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(mecanico)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(mecanico.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {mecanicos.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500">Nenhum mecânico cadastrado</div>
          </div>
        )}
      </div>
    </div>
  );
}

