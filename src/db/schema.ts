import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// 카테고리: 사용자별로 분리, 이름은 사용자 안에서 유일
export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique("categories_user_name_unique").on(t.userId, t.name)],
);

// 저장된 뉴스: categoryId가 null이면 "미분류"
export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    titleKo: text("title_ko").notNull(),
    summaryKo: text("summary_ko").notNull(),
    originalTitle: text("original_title").notNull(),
    // 카테고리를 삭제하면 소속 뉴스는 미분류(null)가 된다
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    publishedAt: timestamp("published_at"),
    savedAt: timestamp("saved_at").notNull().defaultNow(),
  },
  (t) => [index("articles_user_saved_idx").on(t.userId, t.savedAt)],
);

// 원문 링크: 한 뉴스가 여러 소스의 링크를 가질 수 있다
export const articleSources = pgTable(
  "article_sources",
  {
    id: serial("id").primaryKey(),
    // (userId, url) unique 제약을 위해 userId를 함께 둔다
    userId: text("user_id").notNull(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    source: text("source").notNull(), // TechCrunch / The Verge
    url: text("url").notNull(), // 정규화된 URL
    author: text("author"), // 원문 기사 작성자 (RSS에 없으면 null)
  },
  (t) => [unique("article_sources_user_url_unique").on(t.userId, t.url)],
);

// Notion 저장 기록
export const notionSaves = pgTable("notion_saves", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  notionPageUrl: text("notion_page_url").notNull(),
  savedAt: timestamp("saved_at").notNull().defaultNow(),
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type ArticleSource = typeof articleSources.$inferSelect;
export type NewArticleSource = typeof articleSources.$inferInsert;
export type NotionSave = typeof notionSaves.$inferSelect;
