// src/pages/AdminDashboard.jsx (FINAL DENGAN PROMO WA DI FOOTER SAJA)

import React, { useState, useEffect, useCallback, useMemo } from 'react'; 
import { getMenuRecap, getOrdersList, getAllMenus } from '../services/api';
import { connectPrinter, getPrinterStatus } from '../services/bluetooth'; 

// Import komponen
import MenuStatus from '../components/MenuStatus';
import OrderForm from '../components/OrderForm';
import OrderList from '../components/OrderList';

// --- UTILITY ---
const formatRupiah = (number) => {
    // Fungsi ini menghilangkan mata uang (Rp) dan angka di belakang koma (,00)
    // agar rapi untuk WA, lalu hanya mengembalikan angkanya saja (misal: 5.000)
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(number).replace("IDR", "").trim().replace(/\s/g, '').replace(/Rp/, '');
};

function AdminDashboard() {
    const [recapData, setRecapData] = useState(null);
    const [orders, setOrders] = useState([]);
    const [allMenus, setAllMenus] = useState([]);
    const [printerName, setPrinterName] = useState(getPrinterStatus());
    
    const [editingOrderId, setEditingOrderId] = useState(null); 

    // --- Load Data Utama ---
    const loadAllData = useCallback(async () => {
        try {
            const [recap, listOrders, menus] = await Promise.all([
                getMenuRecap(),
                getOrdersList(),
                getAllMenus(),
            ]);
            setRecapData(recap);
            setOrders(listOrders);
            setAllMenus(menus);
        } catch (error) {
            alert('Gagal memuat data utama: ' + error.message);
        }
    }, []);

    useEffect(() => {
        loadAllData();
    }, [loadAllData]);
    
    // --- Logika Koneksi Printer ---
    const handleConnectPrinter = async () => {
        try {
            const name = await connectPrinter();
            setPrinterName(name); 
            alert(`Printer "${name}" berhasil terhubung!`);
        } catch (error) {
            setPrinterName(null); 
            alert('Koneksi Gagal: ' + error.message);
        }
    };
    
    const handleOrderProcessed = () => {
        setEditingOrderId(null); 
        loadAllData(); 
    }
    
    // =======================================================
    // GENERATOR TEKS PROMO WA
    // =======================================================

    const generatePromoText = () => {
        if (!allMenus || allMenus.length === 0) {
            return 'Data menu belum termuat. Mohon tunggu sebentar atau refresh halaman.';
        }

        // Filter menu yang AKTIF dan Stok TIDAK HABIS
        const menuReady = allMenus.filter(menu => 
            menu.isAvailable && (menu.stok === undefined || menu.stok > 0)
        );

        if (menuReady.length === 0) {
            return '🙏 Maaf, semua menu hari ini sudah habis terjual atau non-aktif.';
        }

        let promoText = "Lauk masih ready ya! \n\n";
        
        menuReady.forEach(menu => {
            const price = formatRupiah(menu.harga);
            promoText += `${menu.nama} ${price}\n`;
        });
        return promoText;
    };

    const handleCopyPromo = () => {
        const text = generatePromoText();
        
        if (text.startsWith("Data menu belum termuat") || text.startsWith("🙏 Maaf")) {
            alert(text);
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            alert('Teks promosi berhasil disalin ke clipboard! Sekarang tempel (paste) di status WA Anda.');
        }).catch(err => {
            alert('Gagal menyalin teks. Coba salin manual dari konsol atau periksa izin browser.');
            console.error("Gagal menyalin teks:", err);
            console.log("Teks yang gagal disalin:", text);
        });
    };

    // =======================================================
    // END GENERATOR WA
    // =======================================================


    return (
        <div className="container mx-auto p-4 md:p-8">
            {/* HEADER ASLI: JUDUL + STATUS PRINTER */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b pb-4">
                <h1 className="text-4xl font-extrabold text-gray-800">Dashboard Admin Kasir</h1>
                
                {/* Status & Tombol Printer (Tetap di Header) */}
                <div className="flex items-center space-x-4 mt-4 md:mt-0">
                    <p className={`font-medium text-sm md:text-base ${printerName ? 'text-green-600' : 'text-red-600'}`}>
                        Printer: {printerName || 'Terputus'}
                    </p>
                    <button 
                        onClick={handleConnectPrinter}
                        className={`py-2 px-4 rounded-lg text-white font-semibold transition duration-150 ${printerName ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                        disabled={!!printerName}
                    >
                        {printerName ? 'Tersambung' : 'Hubungkan Printer'}
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                
                {/* Panel Kiri: Rekap & Status Menu (2/5 lebar) */}
                <div className="lg:col-span-2 bg-white shadow-xl rounded-xl p-6 h-full">
                    <h2 className="text-2xl font-semibold text-gray-700 border-b pb-3 mb-4">
                        📊 Rekap Harian & Status Menu
                    </h2>
                    <MenuStatus 
                        recapData={recapData} 
                        loadDataCallback={loadAllData} 
                        formatRupiah={formatRupiah}
                    />
                </div>

                {/* Panel Tengah: Input Pesanan (2/5 lebar) */}
                <div className="lg:col-span-2 bg-white shadow-xl rounded-xl p-6">
                    <h2 className="text-2xl font-semibold text-gray-700 border-b pb-3 mb-4">
                        🛒 Input Pesanan Baru / Edit
                    </h2>
                    <OrderForm 
                        allMenus={allMenus}
                        onOrderProcessed={handleOrderProcessed} 
                        formatRupiah={formatRupiah}
                        editingOrderId={editingOrderId} 
                        setEditingOrderId={setEditingOrderId} 
                    />
                </div>
                
                {/* Panel Kanan: List Pesanan (1/5 lebar) */}
                <div className="lg:col-span-1 bg-white shadow-xl rounded-xl p-6">
                    <h2 className="text-2xl font-semibold text-gray-700 border-b pb-3 mb-4">
                        🗒️ List Pesanan
                    </h2>
                    <OrderList 
                        orders={orders} 
                        loadDataCallback={loadAllData}
                        formatRupiah={formatRupiah}
                        printerStatus={printerName}
                        setEditingOrderId={setEditingOrderId} 
                    />
                </div>

            </div>
            
            {/* FOOTER AKSI: HANYA TOMBOL PROMO WA */}
            <footer className="mt-8 p-4 bg-gray-50 border-t rounded-xl flex justify-center">
                <button
                    onClick={handleCopyPromo}
                    className="py-2 px-6 rounded-lg text-white font-bold transition duration-150 bg-purple-600 hover:bg-purple-700 w-full max-w-sm md:w-auto"
                >
                    📝 Buat & Salin Teks WA (Promo)
                </button>
            </footer>
        </div>
    );
}

export default AdminDashboard;