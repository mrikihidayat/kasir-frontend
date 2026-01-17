// src/components/MenuStatus.jsx (FINAL DENGAN SEARCH & TOTAL TERPESAN)

import React, { useState, useMemo } from 'react'; 
import { updateMenu, toggleMenu, deleteMenuApi, getPendingNotesByMenuIdApi } from '../services/api'; 
import Modal from './Modal';

// Component Internal untuk menampilkan Detail Keterangan Menu
const MenuDetailNotes = ({ notesList, menuName, formatRupiah }) => {
    if (notesList === null) return <div className="text-center p-4 text-indigo-600">Memuat data...</div>;

    return (
        <div className="p-2 bg-white rounded-lg">
            <h4 className="font-bold text-lg mb-2">Keterangan Khusus ({menuName})</h4>
            
            {notesList.length === 0 ? (
                <p className="text-gray-500 italic">Tidak ada keterangan khusus/notes pada pesanan Pending untuk menu ini.</p>
            ) : (
                <ul className="space-y-3 max-h-72 overflow-y-auto border p-2 bg-gray-50 rounded">
                    {notesList.map((item) => (
                        <li key={item.orderId} className="border-b pb-2">
                            <p className="font-semibold text-gray-800">
                                ({item.customerName}) - {item.quantity}x
                            </p>
                            <p className="text-sm italic text-red-600 ml-4">{item.notes}</p>
                        </li>
                    ))}
                </ul>
            )}
            
        </div>
    );
}


const MenuStatus = ({ recapData, loadDataCallback, formatRupiah }) => {
    const [form, setForm] = useState({ id: null, nama: '', harga: '', stok: '' });
    const [searchTerm, setSearchTerm] = useState(''); // State Search
    
    // State BARU untuk Modal Keterangan Menu
    const [isMenuNotesModalOpen, setIsMenuNotesModalOpen] = useState(false);
    const [selectedMenuNotes, setSelectedMenuNotes] = useState(null); 
    const [selectedMenuName, setSelectedMenuName] = useState('');

    // --- Logika Filtering Menu (Search) ---
    const filteredMenuStatus = useMemo(() => {
        if (!recapData || !recapData.menuStatus) return [];
        
        const lowerCaseSearch = searchTerm.toLowerCase();
        
        return recapData.menuStatus.filter(menu => 
            menu.nama.toLowerCase().includes(lowerCaseSearch)
        );
    }, [recapData, searchTerm]);


    // --- Logika Aksi Menu (hanya bagian yang relevan untuk diposting ulang) ---
    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleEdit = (menu) => {
        setForm({ 
            id: menu._id, 
            nama: menu.nama, 
            harga: menu.harga.toString(), 
            stok: menu.stok.toString() 
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const dataToSend = {
                nama: form.nama,
                harga: parseInt(form.harga),
                stok: parseInt(form.stok) || 0,
            };
            
            const result = await updateMenu(dataToSend);
            alert(result.message);
            setForm({ id: null, nama: '', harga: '', stok: '' });
            loadDataCallback();
        } catch (error) {
            alert('Gagal menyimpan menu: ' + error.message);
        }
    };

    const handleToggle = async (id, isAvailable) => {
        if (!confirm(`Yakin ingin ${isAvailable ? 'Non-aktifkan' : 'Aktifkan'} menu ini?`)) return;
        try {
            const result = await toggleMenu(id);
            alert(result.message);
            loadDataCallback();
        } catch (error) {
            alert('Gagal mengubah status: ' + error.message);
        }
    };

    const handleDelete = async (id, nama) => {
        if (!confirm(`PERINGATAN! Yakin ingin menghapus menu "${nama}"? Data hilang permanen.`)) return;
        try {
            const result = await deleteMenuApi(id);
            alert(result.message);
            loadDataCallback();
        } catch (error) {
            alert('Gagal menghapus menu: ' + error.message);
        }
    };
    
    const handleShowMenuNotes = async (menuId, menuName) => {
        setSelectedMenuName(menuName);
        setSelectedMenuNotes(null); // Reset/Loading state
        setIsMenuNotesModalOpen(true);
        
        try {
            const data = await getPendingNotesByMenuIdApi(menuId); 
            setSelectedMenuNotes(data.notesList);
        } catch (error) {
            alert('Gagal mengambil data keterangan: ' + error.message);
            setIsMenuNotesModalOpen(false);
        }
    };
    // --- Akhir Logika Aksi Menu ---

    // --- Render ---
    if (!recapData) return <div className="text-gray-500">Memuat data rekap...</div>;

    const { omzetToday, totalOrdersToday } = recapData; 

    return (
        <div>
            {/* Rekap Summary */}
            <div className="mb-6 space-y-2 p-3 bg-indigo-50 rounded-lg">
                <p className="text-xl">
                    <strong>Total Omzet Hari Ini:</strong> 
                    <span className="font-bold text-green-600 ml-2">{formatRupiah(omzetToday)}</span>
                </p>
                <p className="text-lg">
                    <strong>Total Pesanan:</strong> 
                    <span className="font-bold ml-2">{totalOrdersToday} Order</span>
                </p>
            </div>

            {/* Form Kelola Menu */}
            <h3 className="text-xl font-semibold mt-6 mb-3 border-t pt-3">Kelola Menu Harian</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
                <input 
                    type="text" 
                    name="nama"
                    value={form.nama}
                    onChange={handleChange}
                    placeholder="Nama Menu (cth: Ayam Balado)"
                    required
                    className="w-full p-2 border border-gray-300 rounded"
                    disabled={!!form.id} 
                />
                <input 
                    type="number" 
                    name="harga"
                    value={form.harga}
                    onChange={handleChange}
                    placeholder="Harga (Rp)"
                    required
                    className="w-full p-2 border border-gray-300 rounded"
                />
                <input 
                    type="number" 
                    name="stok"
                    value={form.stok}
                    onChange={handleChange}
                    placeholder="Stok Tersedia (0 jika tak terbatas)"
                    className="w-full p-2 border border-gray-300 rounded"
                />
                <div className="flex space-x-2 pt-2">
                    <button type="submit" className="flex-1 bg-green-600 hover:bg-green-700 text-white p-2 rounded font-semibold">
                        {form.id ? 'UPDATE MENU' : 'TAMBAH MENU BARU'}
                    </button>
                    {form.id && (
                        <button type="button" onClick={() => setForm({ id: null, nama: '', harga: '', stok: '' })} className="bg-gray-500 hover:bg-gray-600 text-white p-2 rounded">
                            Batal Edit
                        </button>
                    )}
                </div>
            </form>

            {/* Status Stok Menu */}
            <h3 className="text-xl font-semibold mt-8 mb-3 border-t pt-3">Daftar Menu & Status Stok</h3>
            
            {/* Input Search BARU */}
            <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari Menu..."
                className="w-full p-2 mb-4 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
            />
            
            <div className="space-y-3">
                {filteredMenuStatus.map(menu => { // MENGGUNAKAN FILTERED MENU
                    let statusText = '';
                    let statusColor = '';

                    if (menu.isAvailable === false) {
                        statusText = 'NON-AKTIF / TIDAK DIJUAL';
                        statusColor = 'text-red-600';
                    } else if (menu.stok === 0 && menu.stok !== undefined) {
                        statusText = 'HABIS (Stok 0)';
                        statusColor = 'text-orange-600';
                    } else {
                        statusText = `READY (${menu.stok || 'Tidak Terbatas'})`;
                        statusColor = 'text-green-600';
                    }

                    return (
                        <div key={menu._id} className="border-b pb-3 flex justify-between items-center">
                            <div>
                                <p className="font-bold text-gray-700">{menu.nama}</p>
                                <p className="text-sm">Harga: {formatRupiah(menu.harga)}</p>
                                
                                {/* MENAMPILKAN KUANTITAS TERPESAN (FINAL) */}
                                <p className={`text-sm font-semibold ${menu.totalOrdered > 0 ? 'text-purple-600' : 'text-gray-500'}`}>
                                    Terpesan: {menu.totalOrdered || 0}
                                </p>
                                
                                <p className={`text-sm ${statusColor}`}>Status: {statusText}</p>
                            </div>
                            <div className="space-x-1 flex items-center">
                                {/* Tombol Detail Keterangan */}
                                <button className="bg-blue-600 hover:bg-blue-700 text-white text-xs p-1 rounded" 
                                    onClick={() => handleShowMenuNotes(menu._id, menu.nama)}>
                                    Detail Keterangan
                                </button>
                                
                                <button className="bg-yellow-500 hover:bg-yellow-600 text-white text-xs p-1 rounded" onClick={() => handleEdit(menu)}>
                                    Edit
                                </button>
                                <button className="bg-indigo-500 hover:bg-indigo-600 text-white text-xs p-1 rounded" onClick={() => handleToggle(menu._id, menu.isAvailable)}>
                                    {menu.isAvailable ? 'Non-aktif' : 'Aktifkan'}
                                </button>
                                <button className="bg-red-500 hover:bg-red-600 text-white text-xs p-1 rounded" onClick={() => handleDelete(menu._id, menu.nama)}>
                                    Hapus
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
            
            {/* Modal Detail Keterangan Menu */}
            <Modal isOpen={isMenuNotesModalOpen} onClose={() => setIsMenuNotesModalOpen(false)} title={`Keterangan Pesanan ${selectedMenuName}`}>
                <MenuDetailNotes 
                    notesList={selectedMenuNotes} 
                    menuName={selectedMenuName} 
                    formatRupiah={formatRupiah}
                />
            </Modal>
        </div>
    );
};

export default MenuStatus;