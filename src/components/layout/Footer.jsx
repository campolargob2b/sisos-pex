import React, { useState } from 'react';
import packageJson from '../../../package.json';
import ChangelogModal from './ChangelogModal';
import DoacaoModal from './DoacaoModal';

export default function Footer() {
  const version = packageJson.version;
  const [isDoacaoModalOpen, setIsDoacaoModalOpen] = useState(false);

  return (
    <>
      <footer className="bg-gray-50 border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-sm text-gray-600">
              © 2024 <span className="font-semibold cursor-pointer hover:underline" onClick={() => setIsDoacaoModalOpen(true)}>SysPex</span>. Todos os direitos reservados.
            </div>
            <div className="text-sm text-gray-600">
              <ChangelogModal>
                <span className="cursor-pointer hover:underline">
                  Versão {version}
                </span>
              </ChangelogModal>
            </div>
          </div>
        </div>
      </footer>
      <DoacaoModal isOpen={isDoacaoModalOpen} onClose={() => setIsDoacaoModalOpen(false)} />
    </>
  );
}

