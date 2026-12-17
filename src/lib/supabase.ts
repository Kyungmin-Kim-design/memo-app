import { createClient } from "@supabase/supabase-js";

// NEXT_PUBLIC_ 값은 빌드할 때 코드에 박히므로 process.env.NAME 형태로 직접 읽어야 한다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    ".env.local에 NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 넣어 주세요.",
  );
}

export const supabase = createClient(url, key);
