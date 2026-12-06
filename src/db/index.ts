import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL이 설정되지 않았습니다 (.env.local 확인)");
}

// Neon HTTP 드라이버: 서버리스 환경에서 쿼리마다 HTTP로 요청한다
const sql = neon(process.env.DATABASE_URL);

export const db = drizzle(sql);
