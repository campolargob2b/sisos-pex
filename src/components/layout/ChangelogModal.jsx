import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '../ui/dialog';
import { marked } from 'marked';
import changelogContent from '@/../CHANGELOG.md?raw';

const htmlContent = marked(changelogContent);

export default function ChangelogModal({ children }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Histórico de Versões (Changelog)</DialogTitle>
          <DialogDescription>
            Abaixo estão as últimas atualizações do sistema.
          </DialogDescription>
        </DialogHeader>
        <div 
          className="prose max-h-[70vh] overflow-y-auto"
          dangerouslySetInnerHTML={{ __html: htmlContent }} 
        />
      </DialogContent>
    </Dialog>
  );
}
