

// Importações necessárias do Firebase SDK
import { getFirestore, collection, getDocs, writeBatch, doc, deleteField } from 'firebase/firestore';
import { db } from './src/firebase/config.js'; // Importando a instância db diretamente

/**
 * Script para migrar dados de ordens de serviço no Firestore.
 * Transforma o campo 'mecanicoId' (string) em 'mecanicosIds' (array de strings).
 */
async function migrarOrdens() {
  console.log('Iniciando migração de dados das ordens de serviço...');
  const ordensRef = collection(db, 'ordens');
  const batch = writeBatch(db);
  let contadorOrdensAtualizadas = 0;

  try {
    const snapshot = await getDocs(ordensRef);

    if (snapshot.empty) {
      console.log('Nenhuma ordem de serviço encontrada. Nenhuma migração necessária.');
      return;
    }

    snapshot.forEach(docSnapshot => {
      const ordemData = docSnapshot.data();
      const docRef = doc(db, 'ordens', docSnapshot.id);

      // Verifica se a ordem já tem o novo formato para evitar re-execuções
      if (ordemData.mecanicosIds) {
        console.log(`Ordem ${docSnapshot.id} já está no novo formato. Pulando.`);
        return;
      }

      // Verifica se o campo antigo 'mecanicoId' existe e é válido
      if (ordemData.mecanicoId && typeof ordemData.mecanicoId === 'string') {
        console.log(`Migrando Ordem ID: ${docSnapshot.id}...`);
        
        // Atualiza o documento:
        // 1. Adiciona o novo campo 'mecanicosIds' com o valor do campo antigo.
        // 2. Remove o campo obsoleto 'mecanicoId'.
        batch.update(docRef, {
          mecanicosIds: [ordemData.mecanicoId],
          mecanicoId: deleteField() // Remove o campo antigo
        });
        contadorOrdensAtualizadas++;
      } else {
        console.warn(`Ordem ${docSnapshot.id} não possui um 'mecanicoId' válido para migrar. Pulando.`);
      }
    });

    if (contadorOrdensAtualizadas > 0) {
      console.log(`\nPreparando para aplicar as alterações em ${contadorOrdensAtualizadas} ordens...`);
      await batch.commit();
      console.log('Migração concluída com sucesso! Todos os documentos foram atualizados.');
    } else {
      console.log('Nenhuma ordem precisou ser atualizada.');
    }

  } catch (error) {
    console.error('Ocorreu um erro durante a migração:', error);
    console.log('Nenhuma alteração foi salva no banco de dados devido ao erro.');
  }
}

// Executa a função de migração
migrarOrdens();
