// src/components/OrderList.jsx (FINAL DENGAN SEARCH & SCROLL)

import React, { useState, useMemo } from 'react';
import { deleteOrderApi, confirmOrder, getOrderDetail } from '../services/api';
import { printData } from '../services/bluetooth';
import Modal from './Modal';

// Component Internal untuk menampilkan detail pesanan (tetap sama)
const OrderDetailContent = ({ order, formatRupiah }) => (
    <div className="space-y-3">
        <h3 className="text-xl font-bold border-b pb-2 mb-2">
            {order.customerName} 
            <span className={`text-sm ml-2 px-2 py-0.5 rounded-full font-medium ${order.isDeliveryOrder ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                {order.isDeliveryOrder ? 'DELIVERY ORDER' : 'AMBIL SENDIRI'}
            </span>
        </h3>
        <ul className="space-y-2 max-h-80 overflow-y-auto">
            {order.items.map((item, index) => (
                <li key={index} className="border-b pb-2 pt-1 text-gray-700">
                    <p className="font-semibold">{item.quantity}x {item.menuName} @{formatRupiah(item.menuPrice)}</p>
                    {item.notes && (
                        <p className="text-sm text-red-600 italic ml-4 mt-0.5">
                            Keterangan: {item.notes}
                        </p>
                    )}
                </li>
            ))}
        </ul>
        <p className="text-2xl font-bold pt-3 text-green-600">
            TOTAL: {formatRupiah(order.totalHarga)}
        </p>
    </div>
);

const OrderList = ({ orders, loadDataCallback, formatRupiah, printerStatus, setEditingOrderId }) => {
    
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
    const [printModalData, setPrintModalData] = useState(null); 
    
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [detailOrderData, setDetailOrderData] = useState(null); 
    
    const [searchTerm, setSearchTerm] = useState(''); // State Search BARU

    // --- Logika Filtering Pesanan (Search) ---
    const filteredOrders = useMemo(() => {
        if (!orders || orders.length === 0) return [];
        
        const lowerCaseSearch = searchTerm.toLowerCase();
        
        return orders.filter(order => 
            order.customerName.toLowerCase().includes(lowerCaseSearch) ||
            order._id.toString().toLowerCase().includes(lowerCaseSearch) 
        );
    }, [orders, searchTerm]);


    // --- Logika Aksi (tetap sama) ---
    const handleDelete = async (id, name) => {
        if (!confirm(`Yakin ingin membatalkan/menghapus pesanan dari ${name}? Stok akan dikembalikan.`)) return;
        try {
            const result = await deleteOrderApi(id);
            alert(result.message);
            loadDataCallback();
        } catch (error) {
            alert('Gagal menghapus: ' + error.message);
        }
    };

    const handleConfirm = async (id, name) => {
        if (!confirm(`Konfirmasi pesanan ${name} TELAH SELESAI?`)) return;
        try {
            const result = await confirmOrder(id);
            alert(result.message);
            loadDataCallback();
        } catch (error) {
            alert('Gagal mengonfirmasi: ' + error.message);
        }
    };
    
    const handlePrintStruk = async (id) => {
        try {
            const result = await getOrderDetail(id);
            setPrintModalData(result);
            setIsPrintModalOpen(true);
        } catch (error) {
            alert('Gagal memuat detail struk: ' + error.message);
        }
    };

    const handlePrintAction = async () => {
        if (!printModalData || !printModalData.receiptText) return;

        try {
            await printData(printModalData.receiptText);
            alert('Struk berhasil dikirim ke printer!');
            setIsPrintModalOpen(false);
        } catch (error) {
            alert('GAGAL CETAK: ' + error.message);
        }
    };
    
    const handleShowDetail = async (id) => {
        try {
            const result = await getOrderDetail(id);
            setDetailOrderData(result.order);
            setIsDetailModalOpen(true);
        } catch (error) {
            alert('Gagal memuat detail pesanan: ' + error.message);
        }
    }
    
    const handleEdit = (orderId) => {
        setEditingOrderId(orderId); // Kirim ID ke parent untuk memicu mode edit di OrderForm
    }

    // --- Warna Status dan Card ---
    const getStatusColor = (status) => {
        switch (status) {
            case 'Selesai': return 'bg-green-100 text-green-800';
            case 'Dibatalkan': return 'bg-red-100 text-red-800';
            default: return 'bg-yellow-100 text-yellow-800'; // Pending/Baru
        }
    };
    
    const getCardColor = (order) => {
        if (order.status === 'Selesai') {
            return 'border-green-300 hover:bg-green-50'; // Hijau jika Selesai
        }
        if (order.status === 'Dibatalkan') {
            return 'border-red-300 opacity-60';
        }
        if (order.isDeliveryOrder) {
            // PRIORITAS: KUNING untuk DO
            return 'border-yellow-500 bg-yellow-100 hover:bg-yellow-200';
        }
        // Default untuk status Pending
        return 'border-gray-200 hover:bg-gray-50'; 
    };

    // --- Render ---
    if (orders.length === 0) {
        return <div className="text-gray-500 p-4">Belum ada pesanan hari ini.</div>;
    }

    return (
        <div className="space-y-4">
            
            {/* Input Search Pesanan */}
            <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari Nama Pelanggan..."
                className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
            />

            {/* List Pesanan (dengan Scroll) */}
            <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2"> {/* PENTING: Batasan tinggi dan scroll */}
                {filteredOrders.map(order => (
                    <div key={order._id} 
                         className={`p-3 rounded-lg shadow-sm border cursor-pointer transition duration-100 ${getCardColor(order)}`}
                         onClick={() => handleShowDetail(order._id)} 
                    >
                        <p className="font-bold text-gray-800">{order.customerName || 'Pelanggan Anonim'}</p>
                        <p className="text-sm">Total: <span className="font-semibold">{formatRupiah(order.totalHarga)}</span></p>
                        <p className="text-xs">Waktu: {new Date(order.timestamp).toLocaleTimeString('id-ID')}</p>
                        
                        <div className="flex flex-wrap gap-1 items-center mt-1 mb-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getStatusColor(order.status)} mr-1`}>
                                {order.status}
                            </span>
                            {order.isDeliveryOrder && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-600 text-white font-medium">
                                    DO
                                </span>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-1 mt-2">
                            {/* Tombol Aksi, menggunakan e.stopPropagation() agar klik card tidak terpicu */}
                            {order.status !== 'Selesai' && (
                                <button className="bg-green-500 hover:bg-green-600 text-white text-xs p-1 rounded" onClick={(e) => { e.stopPropagation(); handleConfirm(order._id, order.customerName); }}>
                                    Selesai
                                </button>
                            )}
                            <button className="bg-indigo-500 hover:bg-indigo-600 text-white text-xs p-1 rounded" onClick={(e) => { e.stopPropagation(); handlePrintStruk(order._id); }}>
                                Cetak
                            </button>
                            <button className="bg-yellow-500 hover:bg-yellow-600 text-white text-xs p-1 rounded" onClick={(e) => { e.stopPropagation(); handleEdit(order._id); }}>
                                Edit
                            </button>
                            <button className="bg-red-500 hover:bg-red-600 text-white text-xs p-1 rounded" onClick={(e) => { e.stopPropagation(); handleDelete(order._id, order.customerName); }}>
                                Batal
                            </button>
                        </div>
                    </div>
                ))}
                
                {filteredOrders.length === 0 && (
                    <div className="text-center text-gray-500 p-8">Tidak ada pesanan yang cocok dengan pencarian Anda.</div>
                )}
            </div>
            

            {/* Modal Detail Pesanan */}
            <Modal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} title="Detail Pesanan">
                {detailOrderData && <OrderDetailContent order={detailOrderData} formatRupiah={formatRupiah} />}
            </Modal>
            
            {/* Modal Cetak Struk */}
            <Modal isOpen={isPrintModalOpen} onClose={() => setIsPrintModalOpen(false)} title="Preview Struk & Cetak">
                {printModalData && (
                    <div className="space-y-4">
                        <p className="font-bold text-lg">Pelanggan: {printModalData.order.customerName}</p>
                        <p className="font-bold text-lg text-green-600">Total: {formatRupiah(printModalData.order.totalHarga)}</p>
                        
                        <div className="bg-gray-50 p-3 rounded max-h-60 overflow-y-auto">
                            <h4 className="text-sm font-semibold mb-1">Tampilan Struk (Siap Kirim ke Printer):</h4>
                            <pre className="text-xs whitespace-pre-wrap font-mono">{printModalData.receiptText}</pre>
                        </div>

                        <button 
                            onClick={handlePrintAction}
                            className={`w-full p-2 rounded font-bold text-white ${printerStatus ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 cursor-not-allowed'}`}
                            disabled={!printerStatus}
                        >
                            {printerStatus ? 'CETAK SEKARANG' : 'HUBUNGKAN PRINTER DAHULU'}
                        </button>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default OrderList;