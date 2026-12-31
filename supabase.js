import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://rzktttfhbzoaftdnzrrs.supabase.co";

const supabasePublishableKey = "sb_publishable_rSnN3LwaMF67b_LfAk_RDQ_-nga1i9r";

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);