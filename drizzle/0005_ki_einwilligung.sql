CREATE TABLE "ki_einwilligung" (
	"user_id" text PRIMARY KEY NOT NULL,
	"version" text NOT NULL,
	"erteilt_am" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ki_einwilligung" ADD CONSTRAINT "ki_einwilligung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;