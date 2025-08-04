import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

export default function RelatorioPecas() {
  const [ordens, setOrdens] = useState([]);
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMecanico, setSelectedMecanico] = useState('all');
  const [totalPecas, setTotalPecas] = useState(0);
  const [mediaPecas, setMediaPecas] = useState(0);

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

  const fetchOrdens = async () => {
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
      let ordensData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        dataFechamento: doc.data().dataFechamento.toDate ? doc.data().dataFechamento.toDate() : new Date(doc.data().dataFechamento)
      }));

      // Apply mechanic filter on the client-side
      if (selectedMecanico !== 'all') {
        ordensData = ordensData.filter(ordem => ordem.mecanicosIds && ordem.mecanicosIds.includes(selectedMecanico));
      }
      
      setOrdens(ordensData);

      if (ordensData.length > 0) {
        const total = ordensData.reduce((acc, ordem) => acc + (ordem.valorPecas || 0), 0);
        setTotalPecas(total);
        setMediaPecas(total / ordensData.length);
      } else {
        setTotalPecas(0);
        setMediaPecas(0);
      }

    } catch (error) {
      console.error("Erro ao buscar ordens de serviço:", error);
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
      'Valor Peças (R$)': ordem.valorPecas.toFixed(2)
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "RelatorioPecas");
    XLSX.writeFile(workbook, "Relatorio_Pecas.xlsx");
  };

  const handlePrint = () => {
    const printContent = reportRef.current.innerHTML;
    const originalContent = document.body.innerHTML;
    
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write('<html><head><title>Imprimir Relatório</title>');
    // You might want to link to your stylesheet for better print formatting
    printWindow.document.write('<link rel="stylesheet" href="/src/index.css" type="text/css" />'); 
    printWindow.document.write('</head><body>');
    printWindow.document.write(printContent);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    
    setTimeout(() => { // Allow content to load
        printWindow.print();
        printWindow.close();
    }, 500);
  };
  
  const formatCurrency = (value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  const chartData = ordens.map(ordem => ({
      date: format(ordem.dataFechamento, 'dd/MM'),
      valorPecas: ordem.valorPecas
  }));

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="bg-white p-4 rounded-lg shadow-md mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Relatório Detalhado de Peças</h1>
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
          <Button onClick={fetchOrdens} disabled={loading}>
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
            <h2 className="text-xl font-semibold mb-4 text-center">Relatório de Custos com Peças</h2>
            <p className="text-center mb-4">Período de {startDate && format(new Date(`${startDate}T00:00:00Z`), 'dd/MM/yyyy')} a {endDate && format(new Date(`${endDate}T23:59:59Z`), 'dd/MM/yyyy')}</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-center">
                <div className="p-4 bg-blue-100 rounded-lg">
                    <h3 className="text-lg font-semibold text-blue-800">Custo Total de Peças</h3>
                    <p className="text-2xl font-bold text-blue-900">{formatCurrency(totalPecas)}</p>
                </div>
                <div className="p-4 bg-green-100 rounded-lg">
                    <h3 className="text-lg font-semibold text-green-800">Custo Médio por OS</h3>
                    <p className="text-2xl font-bold text-green-900">{formatCurrency(mediaPecas)}</p>
                </div>
            </div>

            <div className="mb-8">
                <h3 className="text-lg font-semibold mb-2 text-gray-700">Evolução do Custo com Peças</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis tickFormatter={formatCurrency} />
                        <Tooltip formatter={(value) => formatCurrency(value)} />
                        <Legend />
                        <Line type="monotone" dataKey="valorPecas" name="Valor das Peças" stroke="#8884d8" activeDot={{ r: 8 }} />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            <div>
                <h3 className="text-lg font-semibold mb-2 text-gray-700">Detalhes das Ordens de Serviço</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número OS</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data Fechamento</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mecânico</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Valor Peças</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {ordens.map(ordem => (
                                <tr key={ordem.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ordem.numero}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{format(new Date(ordem.dataFechamento.getTime() + ordem.dataFechamento.getTimezoneOffset() * 60000), 'dd/MM/yyyy')}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ordem.mecanicoNome}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">{formatCurrency(ordem.valorPecas)}</td>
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
