import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { QRCodeCanvas as QRCode } from 'qrcode.react';

export default function DoacaoModal({ isOpen, onClose }) {
  const pixKey = '084b1b98-b39b-42a6-a387-33953f519b32'; // Sua chave PIX aqui

  // O padrão para QR Code de PIX (BR CODE)
  // A estrutura básica é: 00020126...53039865404...5802BR59...60...62...6304....
  // Para uma chave aleatória, a forma mais simples e universal é apenas a chave.
  // Para pagamentos com valor fixo, a estrutura é mais complexa.
  // Por simplicidade, vamos usar apenas a chave no QR Code.

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Apoie o Desenvolvedor</DialogTitle>
          <DialogDescription>
            O SysPex é um projeto de código aberto. Se este sistema é útil para você, considere fazer uma doação para apoiar o desenvolvimento contínuo.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 flex flex-col items-center justify-center">
          <p className="font-semibold">Faça sua doação via Pix!</p>
          <div className="mt-4 p-4 border rounded-lg">
            <QRCode value={pixKey} size={180} />
          </div>
          <div className="mt-4 p-3 bg-gray-100 rounded-md text-center w-full">
            <p className="text-sm text-gray-600 mb-1">Chave Pix (aleatória):</p>
            <p className="font-mono text-base break-all">{pixKey}</p>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
