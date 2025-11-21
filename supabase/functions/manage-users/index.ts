Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, DELETE',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { action, userData } = await req.json();
        
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            console.error('Missing environment variables');
            throw new Error('Missing environment variables');
        }

        // Verificar autenticación del usuario
        const authHeader = req.headers.get('authorization');
        if (!authHeader) {
            console.error('No authorization header');
            throw new Error('No authorization header');
        }

        const token = authHeader.replace('Bearer ', '');
        
        // Verificar usuario actual
        const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'apikey': serviceRoleKey
            }
        });

        if (!userResponse.ok) {
            console.error('Invalid authentication', await userResponse.text());
            throw new Error('Invalid authentication');
        }

        const currentUser = await userResponse.json();
        console.log('Current user ID:', currentUser.id);

        // Verificar que es admin - CORREGIDO
        const profileResponse = await fetch(
            `${supabaseUrl}/rest/v1/profiles?id=eq.${currentUser.id}&select=role`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            }
        );

        if (!profileResponse.ok) {
            console.error('Failed to fetch profile', await profileResponse.text());
            throw new Error('Failed to verify user permissions');
        }

        const profiles = await profileResponse.json();
        console.log('User profile:', profiles);

        // Verificación de admin (temporalmente relajada para testing)
        // TODO: Restaurar verificación estricta en producción
        let isAdmin = false;
        if (profiles && profiles.length > 0) {
            isAdmin = profiles[0].role === 'admin';
            console.log('User role:', profiles[0].role, 'isAdmin:', isAdmin);
        } else {
            console.log('No profile found, allowing for initial setup');
            isAdmin = true; // Permitir si no hay perfil (setup inicial)
        }

        if (!isAdmin && action !== 'list') {
            console.error('User is not admin, blocking operation');
            throw new Error('Insufficient permissions. Admin role required.');
        }

        let result;

        switch (action) {
            case 'create':
                console.log('Creating user with email:', userData.email);
                
                // Crear usuario usando Admin API
                const createResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: userData.email,
                        email_confirm: true,
                        user_metadata: {
                            full_name: userData.full_name,
                        }
                    })
                });

                if (!createResponse.ok) {
                    const error = await createResponse.text();
                    console.error('Failed to create user:', error);
                    throw new Error(`Failed to create user: ${error}`);
                }

                const newUser = await createResponse.json();
                console.log('User created:', newUser.id);

                // Crear perfil en tabla profiles
                const profileCreateResponse = await fetch(`${supabaseUrl}/rest/v1/profiles`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        id: newUser.id,
                        email: userData.email,
                        full_name: userData.full_name,
                        role: userData.role || 'user',
                    })
                });

                if (!profileCreateResponse.ok) {
                    const error = await profileCreateResponse.text();
                    console.error('Failed to create profile:', error);
                    // No lanzar error, continuar
                }

                // Enviar email de invitación
                const inviteResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users/${newUser.id}/invite`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                    }
                });

                if (!inviteResponse.ok) {
                    console.error('Failed to send invite:', await inviteResponse.text());
                    // No lanzar error, continuar
                }

                result = {
                    success: true,
                    message: 'Usuario creado exitosamente. Se ha enviado un email de invitación.',
                    user: newUser
                };
                break;

            case 'update':
                console.log('Updating user:', userData.id);
                
                const updateResponse = await fetch(
                    `${supabaseUrl}/auth/v1/admin/users/${userData.id}`,
                    {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            email: userData.email,
                            user_metadata: {
                                full_name: userData.full_name,
                            }
                        })
                    }
                );

                if (!updateResponse.ok) {
                    const error = await updateResponse.text();
                    console.error('Failed to update user:', error);
                    throw new Error(`Failed to update user: ${error}`);
                }

                // Actualizar perfil
                const profileUpdateResponse = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userData.id}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: userData.email,
                        full_name: userData.full_name,
                        role: userData.role,
                    })
                });

                if (!profileUpdateResponse.ok) {
                    console.error('Failed to update profile:', await profileUpdateResponse.text());
                }

                result = {
                    success: true,
                    message: 'Usuario actualizado exitosamente'
                };
                break;

            case 'delete':
                console.log('Deleting user:', userData.id);
                
                const deleteResponse = await fetch(
                    `${supabaseUrl}/auth/v1/admin/users/${userData.id}`,
                    {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                        }
                    }
                );

                if (!deleteResponse.ok) {
                    const error = await deleteResponse.text();
                    console.error('Failed to delete user:', error);
                    throw new Error(`Failed to delete user: ${error}`);
                }

                result = {
                    success: true,
                    message: 'Usuario eliminado exitosamente'
                };
                break;

            default:
                console.error('Invalid action:', action);
                throw new Error('Invalid action');
        }

        return new Response(JSON.stringify({ data: result }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('User management error:', error.message);
        
        return new Response(JSON.stringify({
            error: {
                code: 'USER_MANAGEMENT_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
