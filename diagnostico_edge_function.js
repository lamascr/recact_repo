// =====================================
// DIAGNÓSTICO DEL EDGE FUNCTION generate-report
// Fecha: 2025-11-02
// Propósito: Identificar causa exacta del HTTP 500
// =====================================

// Script para ejecutar en el navegador después de intentar generar un reporte
// Copiar y pegar en la consola del navegador (F12 -> Console)

console.log('=== DIAGNÓSTICO EDGE FUNCTION generate-report ===\n');

// 1. Verificar variables de entorno del frontend
console.log('1. VARIABLES DE ENTORNO:');
console.log('SUPABASE_URL:', window?.ENV?.SUPABASE_URL || 'No disponible');
console.log('SUPABASE_ANON_KEY:', window?.ENV?.SUPABASE_ANON_KEY ? '***' + window.ENV.SUPABASE_ANON_KEY.slice(-4) : 'No disponible');
console.log('');

// 2. Verificar configuración de autenticación
console.log('2. ESTADO DE AUTENTICACIÓN:');
const authToken = localStorage.getItem('sb-ihxondlqswejvynileap-auth-token');
console.log('Auth Token disponible:', !!authToken);
if (authToken) {
    try {
        const tokenData = JSON.parse(authToken);
        console.log('Token expires_at:', tokenData.expires_at);
        console.log('Token user:', tokenData.user?.email || 'No user data');
    } catch (e) {
        console.log('Error parsing token:', e.message);
    }
}
console.log('');

// 3. Últimas requests HTTP (de Network tab)
console.log('3. ÚLTIMAS REQUESTS HTTP:');
// Buscar requests a generate-report en la pestaña Network
console.log('Abrir pestaña Network (F12 -> Network) y buscar:');
console.log('- generate-report');
console.log('- requests a: ihxondlqswejvynileap.supabase.co/functions/v1/generate-report');
console.log('');

// 4. Errores de consola JavaScript
console.log('4. ERRORES DE CONSOLA:');
console.log('Revisar Console tab para errores JavaScript');
console.log('Buscar: "Error", "Failed", "500", "generate-report"');
console.log('');

// 5. Estado del Storage bucket
console.log('5. VERIFICAR BUCKET reports:');
console.log('URL para verificar bucket: https://ihxondlqswejvynileap.supabase.co/storage/v1/bucket');
console.log('Buckets esperados: reports, barcode-labels, product-images');
console.log('');

// 6. Test directo del Edge Function
console.log('6. TEST DIRECTO:');
console.log('Ejecutar en consola (con usuario autenticado):');
console.log(`
const testReportGeneration = async () => {
    try {
        const token = JSON.parse(localStorage.getItem('sb-ihxondlqswejvynileap-auth-token')).access_token;
        const response = await fetch('https://ihxondlqswejvynileap.supabase.co/functions/v1/generate-report', {
            method: 'POST',
            headers: {
                'Authorization': \`Bearer \${token}\`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                reportType: 'stock',
                dateFrom: '2025-10-01',
                dateTo: '2025-11-02',
                format: 'html'
            })
        });
        
        console.log('Status:', response.status);
        console.log('Status Text:', response.statusText);
        const data = await response.text();
        console.log('Response:', data);
        return response;
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
};

testReportGeneration();
`);
console.log('');

console.log('=== INSTRUCCIONES ===');
console.log('1. Ejecutar este diagnóstico');
console.log('2. Capturar la salida');
console.log('3. Intentar generar un reporte para ver el error HTTP 500');
console.log('4. Revisar pestaña Network para ver el request completo');
console.log('5. Reportar resultados para análisis');
console.log('\n=== FIN DIAGNÓSTICO ===');