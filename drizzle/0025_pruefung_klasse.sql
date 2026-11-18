CREATE TABLE "pruefung_klasse" (
	"pruefung_id" integer NOT NULL,
	"klasse_id" integer NOT NULL,
	CONSTRAINT "pruefung_klasse_pruefung_id_klasse_id_pk" PRIMARY KEY("pruefung_id","klasse_id")
);
--> statement-breakpoint
ALTER TABLE "pruefung_klasse" ADD CONSTRAINT "pruefung_klasse_pruefung_id_pruefung_id_fk" FOREIGN KEY ("pruefung_id") REFERENCES "public"."pruefung"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pruefung_klasse" ADD CONSTRAINT "pruefung_klasse_klasse_id_klasse_id_fk" FOREIGN KEY ("klasse_id") REFERENCES "public"."klasse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pruefung_klasse_klasse_idx" ON "pruefung_klasse" USING btree ("klasse_id");