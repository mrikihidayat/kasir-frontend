import { convert } from 'escpos-xml'; 

// UUID layanan dan karakteristik untuk printer ESC/POS umum (sesuaikan jika perlu)
const BLUETOOTH_SERVICE_UUID = '000018f0-0000-1000-8000-00805f9b34fb'; 
const BLUETOOTH_CHARACTERISTIC_UUID = '00002af1-0000-1000-8000-00805f9b34fb';

let connectedPrinter = null;
let characteristic = null;

// --- A. FUNGSI UNTUK MEMINTA DAN MENGHUBUNGKAN PRINTER ---
export async function connectPrinter() {
    try {
        console.log('Mencari perangkat Bluetooth...');
        
        const device = await navigator.bluetooth.requestDevice({
            filters: [{ services: [BLUETOOTH_SERVICE_UUID] }]
        });

        console.log(`Menghubungkan ke ${device.name || 'perangkat tak dikenal'}...`);
        const server = await device.gatt.connect();

        const service = await server.getPrimaryService(BLUETOOTH_SERVICE_UUID);
        characteristic = await service.getCharacteristic(BLUETOOTH_CHARACTERISTIC_UUID);

        connectedPrinter = device;
        console.log('Koneksi printer berhasil!');
        return connectedPrinter.name || 'Printer Terhubung';

    } catch (error) {
        console.error('Gagal menghubungkan printer:', error);
        throw new Error('Gagal menghubungkan printer. Pastikan Bluetooth aktif dan browser mendukung Web Bluetooth.');
    }
}

// --- B. FUNGSI UNTUK MENGIRIM DATA CETAK ---
export async function printData(receiptText) {
    if (!characteristic) {
        throw new Error('Printer belum terhubung. Harap hubungkan printer terlebih dahulu.');
    }
    
    try {
        // Simple ESC/POS command for centering and cut: 
        // 0x1B, 0x61, 0x01 = Centering
        // 0x1D, 0x56, 0x01 = Partial Cut
        const initialCommand = new Uint8Array([0x1B, 0x61, 0x01]);
        const finalCommand = new Uint8Array([0x0A, 0x0A, 0x0A, 0x1D, 0x56, 0x01]); // 3x newline + Cut

        // Konversi teks struk dari backend menjadi format yang bisa dikirim
        const textEncoder = new TextEncoder();
        const textData = textEncoder.encode(receiptText);

        // Gabungkan perintah
        const combinedData = new Uint8Array(initialCommand.length + textData.length + finalCommand.length);
        combinedData.set(initialCommand, 0);
        combinedData.set(textData, initialCommand.length);
        combinedData.set(finalCommand, initialCommand.length + textData.length);
        
        // Kirim Data
        await characteristic.writeValue(combinedData);
        console.log('Data cetak berhasil dikirim.');

    } catch (error) {
        console.error('Gagal mencetak data:', error);
        throw new Error(`Gagal mengirim data cetak. Cek koneksi printer: ${error.message}`);
    }
}

// --- C. UTILITY: Mendapatkan status koneksi ---
export function getPrinterStatus() {
    return connectedPrinter ? connectedPrinter.name : null;
}