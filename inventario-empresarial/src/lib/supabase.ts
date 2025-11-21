import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ihxondlqswejvynileap.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloeG9uZGxxc3dlanZ5bmlsZWFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMjA4ODAsImV4cCI6MjA3NzU5Njg4MH0.iq9O9I1AOZjErNQoP7u_pQ7rtJKudIjlYIHYnblm_Pw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
