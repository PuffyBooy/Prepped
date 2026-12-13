CREATE TABLE "zahlung_abo" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan" text DEFAULT 'plus' NOT NULL,
	"status" text DEFAULT 'kasse' NOT NULL,
	"stripe_kunde" text,
	"stripe_abo" text,
	"stripe_kasse" text,
	"bis" timestamp with time zone,
	"endet_am_laufzeitende" boolean DEFAULT false NOT NULL,
	"zahler" text DEFAULT 'selbst' NOT NULL,
	"zahler_email" text,
	"anfrage_id" integer,
	"verwalten_token_hash" text,
	"zuweisung_id" integer,
	"testmodus" boolean DEFAULT true NOT NULL,
	"sofort_zustimmung_am" timestamp with time zone,
	"widerruf_verzicht_am" timestamp with time zone,
	"bestaetigt_am" timestamp with time zone,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"geaendert_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "zahlung_abo_stripe_abo_unique" UNIQUE("stripe_abo"),
	CONSTRAINT "zahlung_abo_stripe_kasse_unique" UNIQUE("stripe_kasse"),
	CONSTRAINT "zahlung_abo_verwalten_token_hash_unique" UNIQUE("verwalten_token_hash")
);
--> statement-breakpoint
CREATE TABLE "zahlung_eltern_anfrage" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"email" text NOT NULL,
	"plan" text DEFAULT 'plus' NOT NULL,
	"token_hash" text NOT NULL,
	"token_bis" timestamp with time zone NOT NULL,
	"stand" text DEFAULT 'offen' NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"bezahlt_am" timestamp with time zone,
	CONSTRAINT "zahlung_eltern_anfrage_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "zahlung_ereignis" (
	"id" text PRIMARY KEY NOT NULL,
	"art" text NOT NULL,
	"am" timestamp with time zone DEFAULT now() NOT NULL,
	"ok" boolean DEFAULT false NOT NULL,
	"text" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "zahlung_abo" ADD CONSTRAINT "zahlung_abo_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zahlung_abo" ADD CONSTRAINT "zahlung_abo_anfrage_id_zahlung_eltern_anfrage_id_fk" FOREIGN KEY ("anfrage_id") REFERENCES "public"."zahlung_eltern_anfrage"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zahlung_abo" ADD CONSTRAINT "zahlung_abo_zuweisung_id_plan_zuweisung_id_fk" FOREIGN KEY ("zuweisung_id") REFERENCES "public"."plan_zuweisung"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zahlung_eltern_anfrage" ADD CONSTRAINT "zahlung_eltern_anfrage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "zahlung_abo_user_idx" ON "zahlung_abo" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "zahlung_eltern_anfrage_user_idx" ON "zahlung_eltern_anfrage" USING btree ("user_id","erstellt_am");--> statement-breakpoint
CREATE INDEX "zahlung_ereignis_am_idx" ON "zahlung_ereignis" USING btree ("am");