// src/services/api.js (FINAL DENGAN IP LOKAL BARU)

import axios from 'axios';

// =========================================================================
// PENTING: BASE_URL diubah menggunakan IP lokal Anda: 192.168.1.3
const BASE_URL = 'http://192.168.1.5:4000/api/admin'; 
// =========================================================================

const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// --- Interceptor Respons (Penanganan Error Global) ---
api.interceptors.response.use(
    (response) => response,
    (error) => {
        let errorMessage = 'Terjadi kesalahan pada server atau koneksi.';
        if (error.response && error.response.data && error.response.data.message) {
            errorMessage = error.response.data.message;
        } else if (error.request) {
            errorMessage = 'Gagal terhubung ke server BE. Pastikan IP (192.168.1.3:3000) sudah benar dan server BE berjalan.';
        }
        
        return Promise.reject(new Error(errorMessage));
    }
);


// --- Menu Management ---
export const getMenuRecap = async () => (await api.get('/rekap')).data;
export const getAllMenus = async () => (await api.get('/menu')).data; 
export const updateMenu = async (menuData) => (await api.post('/menu', menuData)).data;
export const toggleMenu = async (id) => (await api.put(`/menu/${id}/toggle`)).data;
export const deleteMenuApi = async (id) => (await api.delete(`/menu/${id}`)).data; 

// BARU: Ambil Notes Pesanan Pending per Menu (Dibutuhkan MenuStatus.jsx)
export const getPendingNotesByMenuIdApi = async (menuId) => (await api.get(`/menu/${menuId}/pending-notes`)).data;


// --- Order Management ---
export const getOrdersList = async () => (await api.get('/orders')).data;
export const getOrderDetail = async (id) => (await api.get(`/order/${id}`)).data;
export const confirmOrder = async (id) => (await api.put(`/order/${id}/confirm`)).data; 

export const submitOrder = async (orderData) => (await api.post('/order', orderData)).data;
export const updateOrder = async (id, orderData) => (await api.put(`/order/${id}`, orderData)).data;
export const deleteOrderApi = async (id) => (await api.delete(`/order/${id}`)).data;