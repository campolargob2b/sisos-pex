import React, { useState, useEffect, useContext } from 'react';
import { collection, getDocs, doc, updateDoc, setDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../../firebase/config';
import { useAuth } from '../../contexts/AuthContext';
import LimpezaDados from './LimpezaDados';

// Modal de Edição
function EditUserModal({ user, onClose, onSave }) {
  const [nome, setNome] = useState(user.nome);
  const [nivelAcesso, setNivelAcesso] = useState(user.nivelAcesso);

  const handleSave = () => {
    onSave(user.id, { nome, nivelAcesso: Number(nivelAcesso) });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
        <h2 className="text-xl font-semibold mb-4">Editar Usuário</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nome</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nível de Acesso</label>
            <select
              value={nivelAcesso}
              onChange={(e) => setNivelAcesso(e.target.value)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              <option value={1}>Funcionário</option>
              <option value={2}>Gestor</option>
            </select>
          </div>
        </div>
        <div className="mt-6 flex justify-end space-x-4">
          <button onClick={onClose} className="px-4 py-2 rounded-md text-gray-700 bg-gray-200 hover:bg-gray-300">
            Cancelar
          </button>
          <button onClick={handleSave} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700">
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}


export default function Usuarios() {
  const { userProfile: currentUser } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // Formulário para novo usuário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [nivelAcesso, setNivelAcesso] = useState(1); // Padrão para funcionário

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const fetchUsuarios = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'usuarios'));
      const usersList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsuarios(usersList);
    } catch (err) {
      setError('Falha ao carregar usuários.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Adiciona o perfil no Firestore usando o UID como ID do documento
      const newUserProfile = {
        nome,
        email,
        nivelAcesso: Number(nivelAcesso),
        ativo: true,
        criadoEm: new Date(),
        atualizadoEm: new Date(),
      };
      await setDoc(doc(db, 'usuarios', user.uid), newUserProfile);


      alert('Usuário criado com sucesso!');
      setEmail('');
      setPassword('');
      setNome('');
      setNivelAcesso(1);
      fetchUsuarios(); // Re-fetch para atualizar a lista

    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Este e-mail já está em uso.');
      } else if (err.code === 'auth/weak-password') {
        setError('A senha deve ter pelo menos 6 caracteres.');
      } else {
        setError(err.message);
      }
      console.error(err);
    }
  };

  const handleUpdateUser = async (userId, updatedData) => {
    try {
      const userDoc = doc(db, 'usuarios', userId);
      await updateDoc(userDoc, { ...updatedData, atualizadoEm: new Date() });
      alert('Usuário atualizado com sucesso!');
      fetchUsuarios();
    } catch (err) {
      setError('Falha ao atualizar usuário.');
      console.error(err);
    }
  };

  const handleToggleUserStatus = async (user) => {
    const newStatus = !user.ativo;
    const action = newStatus ? 'ativar' : 'desativar';
    if (window.confirm(`Tem certeza que deseja ${action} este usuário?`)) {
      try {
        await updateDoc(doc(db, 'usuarios', user.id), { ativo: newStatus, atualizadoEm: new Date() });
        alert(`Usuário foi ${action} com sucesso!`);
        fetchUsuarios();
      } catch (err) {
        setError(`Falha ao ${action} o usuário.`);
        console.error(err);
      }
    }
  };

  if (loading) return <div>Carregando...</div>;
  if (error && !email) return <div className="text-red-500">{error}</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Gerenciamento de Usuários</h1>

      {/* Formulário de Criação */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Criar Novo Usuário</h2>
        {error && <div className="text-red-500 bg-red-100 p-3 rounded mb-4">{error}</div>}
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nome</label>
            <input 
              type="text" 
              value={nome} 
              onChange={(e) => setNome(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Senha</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              required 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nível de Acesso</label>
            <select 
              value={nivelAcesso} 
              onChange={(e) => setNivelAcesso(e.target.value)} 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            >
              <option value={1}>Funcionário</option>
              <option value={2}>Gestor</option>
            </select>
          </div>
          <button 
            type="submit" 
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Criar Usuário
          </button>
        </form>
      </div>

      {/* Lista de Usuários */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Usuários Existentes</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuário</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nível</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {usuarios.map(user => (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{user.nome}</div>
                    <div className="text-sm text-gray-500">{user.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      user.ativo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.nivelAcesso === 2 ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                        {user.nivelAcesso === 2 ? 'Gestor' : 'Funcionário'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-4">
                    <button onClick={() => setEditingUser(user)} className="text-indigo-600 hover:text-indigo-900">
                      Editar
                    </button>
                    <button onClick={() => handleToggleUserStatus(user)} className={user.ativo ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'}>
                      {user.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>


      {editingUser && (
        <EditUserModal 
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={handleUpdateUser}
        />
      )}

      {currentUser && currentUser.nivelAcesso === 2 && (
        <LimpezaDados />
      )}
    </div>
  );
}