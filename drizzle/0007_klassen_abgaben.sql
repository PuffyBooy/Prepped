CREATE TABLE "abgabe" (
	"blatt_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"beispiel" text NOT NULL,
	"verspaetet" boolean DEFAULT false NOT NULL,
	"erledigt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abgabe_blatt_id_user_id_beispiel_pk" PRIMARY KEY("blatt_id","user_id","beispiel")
);
--> statement-breakpoint
CREATE TABLE "abgabe_frage" (
	"blatt_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"beispiel" text NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"beantwortet" boolean DEFAULT false NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abgabe_frage_blatt_id_user_id_beispiel_pk" PRIMARY KEY("blatt_id","user_id","beispiel")
);
--> statement-breakpoint
CREATE TABLE "abgabe_kommentar" (
	"blatt_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"text" text NOT NULL,
	"aktualisiert_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abgabe_kommentar_blatt_id_user_id_pk" PRIMARY KEY("blatt_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "aufgabenblatt" (
	"id" serial PRIMARY KEY NOT NULL,
	"klasse_id" integer NOT NULL,
	"titel" text NOT NULL,
	"eingabe" text NOT NULL,
	"beispiele" jsonb NOT NULL,
	"frist" timestamp with time zone,
	"nach_frist" text DEFAULT 'verspaetet' NOT NULL,
	"schwelle" integer DEFAULT 80 NOT NULL,
	"erstellt_von" text,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "klasse" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"schuljahr" text DEFAULT '' NOT NULL,
	"code" text NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "klasse_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "klassen_mitglied" (
	"klasse_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"rolle" text NOT NULL,
	"von_lehrkraft_angelegt" boolean DEFAULT false NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "klassen_mitglied_klasse_id_user_id_pk" PRIMARY KEY("klasse_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "abgabe" ADD CONSTRAINT "abgabe_blatt_id_aufgabenblatt_id_fk" FOREIGN KEY ("blatt_id") REFERENCES "public"."aufgabenblatt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abgabe" ADD CONSTRAINT "abgabe_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abgabe_frage" ADD CONSTRAINT "abgabe_frage_blatt_id_aufgabenblatt_id_fk" FOREIGN KEY ("blatt_id") REFERENCES "public"."aufgabenblatt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abgabe_frage" ADD CONSTRAINT "abgabe_frage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abgabe_kommentar" ADD CONSTRAINT "abgabe_kommentar_blatt_id_aufgabenblatt_id_fk" FOREIGN KEY ("blatt_id") REFERENCES "public"."aufgabenblatt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abgabe_kommentar" ADD CONSTRAINT "abgabe_kommentar_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ADD CONSTRAINT "aufgabenblatt_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aufgabenblatt" ADD CONSTRAINT "aufgabenblatt_erstellt_von_user_id_fk" FOREIGN KEY ("erstellt_von") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klassen_mitglied" ADD CONSTRAINT "klassen_mitglied_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "klassen_mitglied" ADD CONSTRAINT "klassen_mitglied_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "aufgabenblatt_klasse_idx" ON "aufgabenblatt" USING btree ("klasse_id");--> statement-breakpoint
CREATE INDEX "klassen_mitglied_user_idx" ON "klassen_mitglied" USING btree ("user_id");