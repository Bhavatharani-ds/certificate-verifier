const { createClient } = require('@supabase/supabase-js');
const config = require('./env');

if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
  console.warn(
    '[SCVP] Warning: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in backend/.env'
  );
}

const supabase = createClient(
  config.supabaseUrl || 'https://placeholder.supabase.co',
  config.supabaseServiceRoleKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

async function checkSupabaseConnection() {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in backend/.env');
  }
  const { error } = await supabase.from('counters').select('_id').limit(1);
  if (error) {
    throw new Error(`Supabase connection check failed: ${error.message}`);
  }
}

module.exports = { supabase, checkSupabaseConnection };
