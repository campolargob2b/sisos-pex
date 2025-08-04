import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { DollarSign, FileText, TrendingUp, Eye, EyeOff } from 'lucide-react';

// Modal para verificação de admin
function AdminAuthModal({ onClose, onSuccess }) {
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { logout } = useAuth();

  const handleVerify = async () => {
    if (!adminEmail || !adminPassword) {
      setError('Por favor, preencha e-mail e senha.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      // Tenta logar o admin temporariamente
      const adminCredential = await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
      const adminUser = adminCredential.user;

      // Verifica o perfil do admin no Firestore
      const userDoc = await getDoc(doc(db, 'usuarios', adminUser.uid));
      if (userDoc.exists() && userDoc.data().nivelAcesso === 2) {
        onSuccess(); // Sucesso!
        onClose();
      } else {
        setError('Credenciais válidas, mas o usuário não é um administrador.');
      }
    } catch (err) {
      setError('Credenciais de administrador inválidas.');
      console.error(err);
    } finally {
      // Importante: Desloga o admin para restaurar a sessão do usuário original
      await logout();
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm">
        <h2 className="text-xl font-semibold mb-4">Autorização de Administrador</h2>
        <p className="text-sm text-gray-600 mb-4">Para exibir os valores, por favor, insira as credenciais de um administrador.</p>
        {error && <div className="text-red-500 bg-red-100 p-3 rounded mb-4">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email do Administrador</label>
            <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Senha do Administrador</label>
            <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
          </div>
        </div>
        <div className="mt-6 flex justify-end space-x-4">
          <button onClick={onClose} disabled={loading} className="px-4 py-2 rounded-md text-gray-700 bg-gray-200 hover:bg-gray-300 disabled:opacity-50">
            Cancelar
          </button>
          <button onClick={handleVerify} disabled={loading} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400">
            {loading ? 'Verificando...' : 'Autorizar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { userProfile } = useAuth();
  const isGestor = userProfile?.nivelAcesso === 2;

  const [ordens, setOrdens] = useState([]);
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroMes, setFiltroMes] = useState('');
  const [filtroMecanico, setFiltroMecanico] = useState('');
  
  const [valoresVisiveis, setValoresVisiveis] = useState(isGestor);
  const [showAdminPrompt, setShowAdminPrompt] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [ordensSnapshot, mecanicosSnapshot] = await Promise.all([
        getDocs(collection(db, 'ordens')),
        getDocs(collection(db, 'mecanicos'))
      ]);
      const ordensData = ordensSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const mecanicosData = mecanicosSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setOrdens(ordensData);
      setMecanicos(mecanicosData);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    if (!valoresVisiveis) return 'R$ ***';
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const filtrarOrdens = () => {
    let ordensFiltradas = [...ordens];
    if (filtroMes) {
      const [ano, mes] = filtroMes.split('-');
      ordensFiltradas = ordensFiltradas.filter(ordem => {
        const dataFechamento = new Date(ordem.dataFechamento.seconds * 1000);
        return dataFechamento.getUTCFullYear() === parseInt(ano) && dataFechamento.getUTCMonth() === parseInt(mes) - 1;
      });
    }
    if (filtroMecanico) {
      ordensFiltradas = ordensFiltradas.filter(ordem => ordem.mecanicosIds && ordem.mecanicosIds.includes(filtroMecanico));
    }
    return ordensFiltradas;
  };

  const calcularEstatisticas = () => {
    const ordensFiltradas = filtrarOrdens();
    const totalOrdens = ordensFiltradas.length;
    const totalMaoObra = ordensFiltradas.reduce((sum, ordem) => sum + (ordem.valorMaoObra || 0), 0);
    const totalPecas = ordensFiltradas.reduce((sum, ordem) => sum + (ordem.valorPecas || 0), 0);
    const totalGeral = totalMaoObra + totalPecas;
    return { totalOrdens, totalMaoObra, totalPecas, totalGeral };
  };

  const gerarDadosGraficoMecanicos = () => {
    const ordensFiltradas = filtrarOrdens();
    const dadosPorMecanico = {};

    ordensFiltradas.forEach(ordem => {
      const { mecanicosIds, valorMaoObra } = ordem;
      if (!mecanicosIds || mecanicosIds.length === 0) return;

      const valorPorMecanico = valorMaoObra / mecanicosIds.length;

      mecanicosIds.forEach(mecanicoId => {
        const mecanico = mecanicos.find(m => m.id === mecanicoId);
        if (!dadosPorMecanico[mecanicoId]) {
          dadosPorMecanico[mecanicoId] = {
            nome: mecanico?.nome || 'Desconhecido',
            valorMaoObra: 0, comissao: 0, ordens: 0,
            porcentagemComissao: mecanico?.porcentagemComissao || 0
          };
        }
        dadosPorMecanico[mecanicoId].valorMaoObra += valorPorMecanico;
        dadosPorMecanico[mecanicoId].ordens += 1; // Ou 1/mecanicosIds.length para ordens fracionadas
        dadosPorMecanico[mecanicoId].comissao = dadosPorMecanico[mecanicoId].valorMaoObra * (dadosPorMecanico[mecanicoId].porcentagemComissao / 100);
      });
    });

    return Object.values(dadosPorMecanico);
  };

  const estatisticas = calcularEstatisticas();
  const dadosGrafico = gerarDadosGraficoMecanicos();
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  if (loading) return <div className="text-lg text-center py-10">Carregando relatórios...</div>;

  return (
    <div className="space-y-6">
      {showAdminPrompt && <AdminAuthModal onClose={() => setShowAdminPrompt(false)} onSuccess={() => setValoresVisiveis(true)} />}
      
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard e Relatórios</h1>
        {!isGestor && (
          <button onClick={() => setValoresVisiveis(!valoresVisiveis)} className="text-blue-600 hover:text-blue-800 flex items-center space-x-2">
            {valoresVisiveis ? <EyeOff size={20} /> : <Eye size={20} />}
            <span>{valoresVisiveis ? 'Ocultar Valores' : 'Mostrar Valores'}</span>
          </button>
        )}
      </div>

      {isGestor && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Filtros</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Filtrar por Mês</label>
              <input type="month" value={filtroMes} onChange={(e) => setFiltroMes(e.target.value)} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Filtrar por Mecânico</label>
              <select value={filtroMecanico} onChange={(e) => setFiltroMecanico(e.target.value)} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
                <option value="">Todos os mecânicos</option>
                {mecanicos.map((mecanico) => <option key={mecanico.id} value={mecanico.id}>{mecanico.nome}</option>)}
              </select>
            </div>
          </div>
          {(filtroMes || filtroMecanico) && (
            <div className="mt-4">
              <button onClick={() => { setFiltroMes(''); setFiltroMecanico(''); }} className="text-sm text-blue-600 hover:text-blue-800">
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0"><FileText className="h-6 w-6 text-gray-400" /></div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total de Ordens</dt>
                  <dd className="text-lg font-medium text-gray-900">{estatisticas.totalOrdens}</dd>
                </dl>
              </div>
            </div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0"><DollarSign className="h-6 w-6 text-gray-400" /></div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Valor Mão de Obra</dt>
                  <dd className="text-lg font-medium text-gray-900">{formatCurrency(estatisticas.totalMaoObra)}</dd>
                </dl>
              </div>
            </div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0"><TrendingUp className="h-6 w-6 text-gray-400" /></div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Valor Peças</dt>
                  <dd className="text-lg font-medium text-gray-900">{formatCurrency(estatisticas.totalPecas)}</dd>
                </dl>
              </div>
            </div>
        </div>
        <div className="bg-white overflow-hidden shadow rounded-lg p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0"><DollarSign className="h-6 w-6 text-gray-400" /></div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Geral</dt>
                  <dd className="text-lg font-medium text-gray-900">{formatCurrency(estatisticas.totalGeral)}</dd>
                </dl>
              </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Valor de Mão de Obra por Mecânico</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dadosGrafico}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="nome" />
              <YAxis tickFormatter={val => valoresVisiveis ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val) : ''} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="valorMaoObra" fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Comissões por Mecânico</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={dadosGrafico} cx="50%" cy="50%" labelLine={false} label={({ nome, comissao }) => valoresVisiveis ? `${nome}: ${formatCurrency(comissao)}` : nome} outerRadius={80} fill="#8884d8" dataKey="comissao">
                {dadosGrafico.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Detalhes por Mecânico</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mecânico</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ordens</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor Mão de Obra</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">% Comissão</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor Comissão</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {dadosGrafico.map((mecanico, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{mecanico.nome}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{mecanico.ordens}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatCurrency(mecanico.valorMaoObra)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{valoresVisiveis ? `${mecanico.porcentagemComissao}%` : '**'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">{formatCurrency(mecanico.comissao)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

