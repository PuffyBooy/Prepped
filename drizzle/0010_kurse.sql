CREATE TABLE "abgabe_datei" (
	"id" serial PRIMARY KEY NOT NULL,
	"blatt_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"dateiname" text NOT NULL,
	"datei" text NOT NULL,
	"groesse" integer NOT NULL,
	"typ" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abgabe_datei_datei_unique" UNIQUE("datei")
);
--> statement-breakpoint
CREATE TABLE "kurs" (
	"id" serial PRIMARY KEY NOT NULL,
	"fach" text NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kurs_klasse" (
	"kurs_id" integer NOT NULL,
	"klasse_id" integer NOT NULL,
	CONSTRAINT "kurs_klasse_kurs_id_klasse_id_pk" PRIMARY KEY("kurs_id","klasse_id")
);
--> statement-breakpoint
CREATE TABLE "kurs_lehrkraft" (
	"kurs_id" integer NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "kurs_lehrkraft_kurs_id_user_id_pk" PRIMARY KEY("kurs_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "kurs_thema" (
	"kurs_id" integer NOT NULL,
	"thema_id" text NOT NULL,
	"zugewiesen_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kurs_thema_kurs_id_thema_id_pk" PRIMARY KEY("kurs_id","thema_id")
);
--> statement-breakpoint
CREATE TABLE "thema_info" (
	"thema_id" text PRIMARY KEY NOT NULL,
	"besitzer_id" text,
	"fuer_alle" boolean DEFAULT false NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ALTER COLUMN "klasse_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ADD COLUMN "kurs_id" integer;--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ADD COLUMN "datei_abgabe" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ADD COLUMN "archiviert" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "pruefung" ADD COLUMN "kurs_id" integer;--> statement-breakpoint
ALTER TABLE "pruefung" ADD COLUMN "erstellt_von" text;--> statement-breakpoint
ALTER TABLE "abgabe_datei" ADD CONSTRAINT "abgabe_datei_blatt_id_aufgabenblatt_id_fk" FOREIGN KEY ("blatt_id") REFERENCES "public"."aufgabenblatt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abgabe_datei" ADD CONSTRAINT "abgabe_datei_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs" ADD CONSTRAINT "kurs_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_klasse" ADD CONSTRAINT "kurs_klasse_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_klasse" ADD CONSTRAINT "kurs_klasse_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_lehrkraft" ADD CONSTRAINT "kurs_lehrkraft_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_lehrkraft" ADD CONSTRAINT "kurs_lehrkraft_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kurs_thema" ADD CONSTRAINT "kurs_thema_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thema_info" ADD CONSTRAINT "thema_info_besitzer_id_user_id_fk" FOREIGN KEY ("besitzer_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "abgabe_datei_blatt_idx" ON "abgabe_datei" USING btree ("blatt_id","user_id");--> statement-breakpoint
CREATE INDEX "kurs_klasse_klasse_idx" ON "kurs_klasse" USING btree ("klasse_id");--> statement-breakpoint
CREATE INDEX "kurs_lehrkraft_user_idx" ON "kurs_lehrkraft" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "kurs_thema_thema_idx" ON "kurs_thema" USING btree ("thema_id");--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ADD CONSTRAINT "aufgabenblatt_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pruefung" ADD CONSTRAINT "pruefung_kurs_id_kurs_id_fk" FOREIGN KEY ("kurs_id") REFERENCES "public"."kurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pruefung" ADD CONSTRAINT "pruefung_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "aufgabenblatt_kurs_idx" ON "aufgabenblatt" USING btree ("kurs_id");--> statement-breakpoint
CREATE INDEX "pruefung_kurs_idx" ON "pruefung" USING btree ("kurs_id");