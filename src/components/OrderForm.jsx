// src/components/OrderForm.jsx (FINAL FIX INPUT KUANTITAS)

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'; // FIX: Tambahkan useCallback
import { submitOrder, updateOrder, getOrderDetail } from '../services/api'; 

const OrderForm = ({ allMenus, onOrderProcessed, formatRupiah, editingOrderId, setEditingOrderId }) => {
    const [customerName, setCustomerName] = useState('');
    const [isDeliveryOrder, setIsDeliveryOrder] = useState(false);
    const [quantities, setQuantities] = useState({});
    const [notes, setNotes] = useState({});
    const [isEditMode, setIsEditMode] = useState(false);
    const [isLoadingEdit, setIsLoadingEdit] = useState(false); 
    const [searchTerm, setSearchTerm] = useState(''); 

    const nameInputRef = useRef(null); 
    
    // PENTING: Membuat handleResetForm bisa diakses oleh useEffect
    const handleResetForm = useCallback(() => {
        setCustomerName('');
        setIsDeliveryOrder(false);
        setQuantities({});
        setNotes({});
        setIsEditMode(false);
        setEditingOrderId(null);
        setIsLoadingEdit(false);
        setSearchTerm('');
        
        if (nameInputRef.current) {
            nameInputRef.current.focus(); 
        }
    }, [setEditingOrderId]);

    // --- Load Edit Data Triggered by editingOrderId ---
    useEffect(() => {
        if (editingOrderId) {
            setIsLoadingEdit(true);
            setIsEditMode(true);
            setSearchTerm(''); 
            
            const fetchOrderToEdit = async () => {
                try {
                    const result = await getOrderDetail(editingOrderId);
                    const orderToEdit = result.order;
                    
                    setCustomerName(orderToEdit.customerName || '');
                    setIsDeliveryOrder(orderToEdit.isDeliveryOrder || false);
                    
                    const initialQuantities = {};
                    const initialNotes = {};
                    
                    orderToEdit.items.forEach(item => {
                        // Saat load, simpan kuantitas sebagai string jika 0, agar bisa dihapus
                        initialQuantities[item.menuId] = item.quantity === 0 ? '' : item.quantity.toString(); 
                        initialNotes[item.menuId] = item.notes || '';
                    });
                    
                    setQuantities(initialQuantities);
                    setNotes(initialNotes);
                    
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    
                } catch (error) {
                    alert('Gagal memuat data pesanan untuk diubah: ' + error.message);
                    setEditingOrderId(null);
                } finally {
                    setIsLoadingEdit(false);
                }
            };

            fetchOrderToEdit();
        } else {
            if (isEditMode) { 
                handleResetForm();
            }
        }
    }, [editingOrderId, handleResetForm, isEditMode, setEditingOrderId]);

    // --- Logika Filtering Menu (Search) ---
    const filteredAllMenus = useMemo(() => {
        if (!allMenus || allMenus.length === 0) return [];
        
        const lowerCaseSearch = searchTerm.toLowerCase();
        
        return allMenus.filter(menu => 
            menu.nama.toLowerCase().includes(lowerCaseSearch)
        );
    }, [allMenus, searchTerm]);


    // --- Handlers PERBAIKAN QTY CHANGE (Fix Input 0/Kosong) ---
    const handleQtyChange = (menuId, value) => {
        // Jika input kosong, simpan sebagai string kosong.
        if (value === '') {
             setQuantities(prev => ({ ...prev, [menuId]: '' }));
             return;
        }
        
        // Pastikan nilai yang dimasukkan adalah angka valid
        const numValue = Number(value);
        if (isNaN(numValue) || numValue < 0) {
            return; // Abaikan input non-angka negatif
        }
        
        // Simpan sebagai angka (jika bukan string kosong)
        setQuantities(prev => ({ ...prev, [menuId]: numValue }));
    };

    const handleNotesChange = (menuId, value) => {
        setNotes(prev => ({ ...prev, [menuId]: value }));
    };
    
    // --- Perhitungan Total Harga ---
    const currentTotal = useMemo(() => {
        let total = 0;
        allMenus.forEach(menu => {
            // Gunakan Number(quantities[menu._id]) untuk memastikan perhitungan menggunakan angka (jika string kosong, hasilnya 0)
            const qty = Number(quantities[menu._id]) || 0; 
            total += menu.harga * qty;
        });
        return total;
    }, [quantities, allMenus]);


    // --- Submit Form (PENTING: Memanggil onOrderProcessed) ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const items = [];
        allMenus.forEach(menu => {
            // Pastikan kita menggunakan nilai numerik yang valid (Number()) saat submit
            const qty = Number(quantities[menu._id]) || 0; 
            if (qty > 0) {
                items.push({ menuId: menu._id, quantity: qty, notes: notes[menu._id] || '' });
            }
        });

        if (items.length === 0) {
            alert('Pilih minimal satu menu dengan kuantitas lebih dari 0.');
            return;
        }

        const orderData = { customerName, items, isDeliveryOrder };
        
        try {
            let result;
            if (isEditMode) {
                result = await updateOrder(editingOrderId, orderData);
            } else {
                result = await submitOrder(orderData);
            }

            alert(`SUKSES! Pesanan ${customerName} berhasil ${isEditMode ? 'diubah' : 'dibuat'}!`);
            
            console.log(result.receipt); 

            onOrderProcessed(); // Memicu refresh data di AdminDashboard

            // Setelah sukses, reset dan fokus ke input nama
            handleResetForm(); 

        } catch (error) {
            alert('Gagal memproses pesanan: ' + error.message);
        }
    };

    if (isLoadingEdit) {
        return <div className="text-center p-8 text-xl font-semibold text-indigo-600">Memuat data pesanan untuk diubah...</div>;
    }
    
    // Fungsi bantuan untuk mendapatkan nilai input, agar angka 0 tidak ditampilkan jika input kosong
    const getInputValue = (menuId) => {
        const val = quantities[menuId];
        // Jika val adalah string kosong (setelah dihapus oleh user), kembalikan string kosong.
        if (val === '') return '';
        // Jika val adalah undefined (default state), kembalikan 0
        if (val === undefined) return 0;
        // Jika val adalah angka, kembalikan angka tersebut.
        return val;
    }


    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <input 
                ref={nameInputRef} // Pasang ref di sini
                type="text" 
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama Pelanggan (WA)"
                required
                className="w-full p-2 border border-gray-300 rounded"
            />
            
            <label className="flex items-center space-x-2">
                <input 
                    type="checkbox" 
                    checked={isDeliveryOrder}
                    onChange={(e) => setIsDeliveryOrder(e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                />
                <span className="font-medium text-gray-700">Delivery Order (DO)</span>
            </label>

            <h3 className="text-lg font-semibold border-t pt-4">Daftar Menu:</h3>
            
            {/* Input Search BARU */}
            <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari Menu..."
                className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
            />

            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {filteredAllMenus.map(menu => {
                    const isUnavailable = !menu.isAvailable || (menu.stok === 0 && menu.stok !== undefined);
                    const statusText = isUnavailable ? ' (HABIS/NON-AKTIF)' : (menu.stok > 0 ? ` (Stok: ${menu.stok})` : '');
                    
                    return (
                        <div key={menu._id} className={`flex flex-col p-2 rounded ${isUnavailable ? 'bg-gray-100' : 'bg-white'}`}>
                            <div className="flex items-center justify-between">
                                <label className={`font-medium ${isUnavailable ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                    {menu.nama} - {formatRupiah(menu.harga)} {statusText}
                                </label>
                                <input 
                                    type="number" 
                                    min="0"
                                    // PENTING: Menggunakan getInputValue untuk menghindari visual 0 yang tidak bisa dihapus
                                    value={getInputValue(menu._id)} 
                                    onChange={(e) => handleQtyChange(menu._id, e.target.value)}
                                    className="w-16 p-1 border border-gray-300 rounded text-center"
                                    disabled={isUnavailable}
                                />
                            </div>
                            <input
                                type="text"
                                value={notes[menu._id] || ''}
                                onChange={(e) => handleNotesChange(menu._id, e.target.value)}
                                placeholder="Keterangan (cth: Paha semua, Sambal Pisah)"
                                className="mt-1 w-full p-1 border border-gray-200 rounded text-sm"
                            />
                        </div>
                    );
                })}
            </div>

            <p className="text-xl font-bold border-t pt-4">
                Total Pesanan: <span className="text-green-600">{formatRupiah(currentTotal)}</span>
            </p>

            <div className="flex space-x-2 pt-2">
                <button 
                    type="submit" 
                    className={`flex-1 p-3 rounded font-bold text-white transition duration-150 ${isEditMode ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-green-600 hover:bg-green-700'}`}
                >
                    {isEditMode ? 'SIMPAN PERUBAHAN PESANAN' : 'BUAT PESANAN BARU'}
                </button>
                {isEditMode && (
                    <button type="button" onClick={handleResetForm} className="p-3 bg-gray-500 hover:bg-gray-600 text-white rounded font-bold">
                        Batal
                    </button>
                )}
            </div>
        </form>
    );
};

export default OrderForm;