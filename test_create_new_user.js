const SUPABASE_URL = "https://ihxondlqswejvynileap.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloeG9uZGxxc3dlanZ5bmlsZWFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMjA4ODAsImV4cCI6MjA3NzU5Njg4MH0.iq9O9I1AOZjErNQoP7u_pQ7rtJKudIjlYIHYnblm_Pw";

async function test() {
    const loginResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
            email: 'gywlaaqd@minimax.com',
            password: 'r59lYixVEi'
        })
    });

    if (!loginResponse.ok) {
        console.error('Login failed:', await loginResponse.text());
        return;
    }

    const loginData = await loginResponse.json();
    const token = loginData.access_token;
    console.log('✓ Login successful');

    // Usar email único con timestamp
    const uniqueEmail = `test.${Date.now()}@ejemplo.com`;
    console.log('Creating user with email:', uniqueEmail);

    const response = await fetch(`${SUPABASE_URL}/functions/v1/manage-users`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'apikey': SUPABASE_ANON_KEY,
            'Content-Type': 'application/json',
            'x-client-info': 'supabase-js-test/1.0.0'
        },
        body: JSON.stringify({
            action: 'create',
            userData: {
                email: uniqueEmail,
                full_name: 'Usuario Test Nuevo',
                role: 'user'
            }
        })
    });

    console.log('Status:', response.status);
    const responseText = await response.text();
    console.log('Response:', responseText);
    
    if (response.status === 200) {
        console.log('✓ Usuario creado exitosamente!');
    } else {
        console.log('✗ Error al crear usuario');
    }
}

test().catch(console.error);
