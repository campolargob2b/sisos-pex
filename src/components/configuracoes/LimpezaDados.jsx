import React, { useState } from 'react';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Terminal } from 'lucide-react';

export default function LimpezaDados() {
  const [loading, setLoading] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleClearData = async () => {
    if (confirmText !== 'LIMPAR') {
      setError('Você deve digitar "LIMPAR" para confirmar a exclusão.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const collectionsToDelete = ['ordens', 'mecanicos'];
      const batch = writeBatch(db);

      for (const collectionName of collectionsToDelete) {
        const querySnapshot = await getDocs(collection(db, collectionName));
        querySnapshot.docs.forEach((doc) => {
          batch.delete(doc.ref);
        });
      }

      await batch.commit();
      setSuccess('Todos os dados de ordens e mecânicos foram limpos com sucesso!');
      setConfirmText('');
    } catch (err) {
      console.error('Erro ao limpar dados:', err);
      setError('Ocorreu um erro ao tentar limpar os dados. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 p-6 border border-red-300 bg-red-50 rounded-lg">
      <h2 className="text-xl font-bold text-red-800">Zona de Perigo: Limpeza de Dados</h2>
      <p className="text-red-700 mt-2">
        Atenção: Esta ação é irreversível e irá apagar permanentemente todos os dados de
        <strong>Ordens de Serviço</strong> e <strong>Mecânicos</strong> do banco de dados.
        Os dados de usuários não serão afetados.
      </p>

      {error && (
        <Alert variant="destructive" className="mt-4">
          <Terminal className="h-4 w-4" />
          <AlertTitle>Erro</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert variant="success" className="mt-4">
          <Terminal className="h-4 w-4" />
          <AlertTitle>Sucesso</AlertTitle>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className="mt-4">
        <label htmlFor="confirm-input" className="block text-sm font-medium text-gray-700">
          Para confirmar, digite <strong>LIMPAR</strong> no campo abaixo:
        </label>
        <Input
          id="confirm-input"
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder='Digite LIMPAR'
          className="mt-1 w-full md:w-1/3"
        />
      </div>

      <Button
        onClick={handleClearData}
        disabled={loading || confirmText !== 'LIMPAR'}
        variant="destructive"
        className="mt-4"
      >
        {loading ? 'Limpando...' : 'Limpar Todos os Dados'}
      </Button>
    </div>
  );
}
