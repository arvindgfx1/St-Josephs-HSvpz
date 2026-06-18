;(function () {
  var SUPABASE_URL = 'https://ffujehodgedslyfwtyhq.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZmdWplaG9kZ2Vkc2x5Znd0eWhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3OTM2NjUsImV4cCI6MjA5NzM2OTY2NX0.lnsYwYvv--Yc61W9tsz0cofgCce5fMYlGvXLJwxrBqQ';

  if (!window.supabaseClient) {
    window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        // Prevents Supabase from trying to redirect to the current URL on login
        // which fails under file:// protocol
        detectSessionInUrl: false,
        persistSession: true,
        autoRefreshToken: true
      }
    });
    console.log('Supabase client initialized — St-Josephs-HSvpz');
  }
})();
