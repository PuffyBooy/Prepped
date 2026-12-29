--
-- PostgreSQL database dump
--


-- Dumped from database version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: klasse; Type: TABLE DATA; Schema: public; Owner: -
--

SET SESSION AUTHORIZATION DEFAULT;

ALTER TABLE public.klasse DISABLE TRIGGER ALL;

COPY public.klasse (id, name, schuljahr, code, erstellt_am, demo_welt, stufe) FROM stdin;
378	7b	Demo	526H-BRXT	2026-11-23 14:04:32.768898+00	233	7
379	7b	Demo	RCE8-R22M	2026-11-23 14:04:39.403572+00	234	7
380	7b	Demo	RZH7-WWJE	2026-11-23 14:05:16.42561+00	235	7
15	9a		NMRS-5CTM	2026-11-16 17:14:37.750364+00	\N	8
16	8c		XADN-HVJC	2026-11-16 17:14:38.074321+00	\N	7
\.


ALTER TABLE public.klasse ENABLE TRIGGER ALL;

--
-- Data for Name: user; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public."user" DISABLE TRIGGER ALL;

COPY public."user" (id, name, email, email_verified, image, created_at, updated_at, username, display_username, role, banned, ban_reason, ban_expires, last_login_at, vorname, nachname, nummer, demo_welt, postfach_gelesen_am, tour_gesehen_am, hinweise_gesehen, neuigkeiten_gesehen_am) FROM stdin;
88b72aa9-108f-4033-a5a4-7db0bc0cc007	demo-2c3693d7-lehrerin	demo-2c3693d7-lehrerin@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-lehrerin	demo-2c3693d7-lehrerin	lehrkraft	f	\N	\N	\N	Laura	Lehner	3047	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
d1076d5c-09ac-415b-b069-5733cfd8ee77	demo-7e2a6d46-ben	demo-7e2a6d46-ben@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-ben	demo-7e2a6d46-ben	mitglied	f	\N	\N	\N	Ben	Huber	3033	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
917ddab8-49c6-4806-a32b-a78596090255	demo-7e2a6d46-lea	demo-7e2a6d46-lea@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-lea	demo-7e2a6d46-lea	mitglied	f	\N	\N	\N	Lea	Gruber	3034	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
7de4d8d1-0fe5-4b50-b7ed-3f4630a68c85	demo-7e2a6d46-noah	demo-7e2a6d46-noah@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-noah	demo-7e2a6d46-noah	mitglied	f	\N	\N	\N	Noah	Wagner	3035	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
f4b511d3-4e62-4035-9dfa-d3417c6fc994	demo-7e2a6d46-emma	demo-7e2a6d46-emma@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-emma	demo-7e2a6d46-emma	mitglied	f	\N	\N	\N	Emma	Bauer	3036	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
b90f06eb-24b0-44b9-b0f8-59a59094ee9c	demo-7e2a6d46-paul	demo-7e2a6d46-paul@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-paul	demo-7e2a6d46-paul	mitglied	f	\N	\N	\N	Paul	Steiner	3037	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
6311c9eb-285d-4c1c-9088-ffbe864e681b	demo-7e2a6d46-mia	demo-7e2a6d46-mia@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-mia	demo-7e2a6d46-mia	mitglied	f	\N	\N	\N	Mia	Hofer	3038	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
c1f79411-6ab6-4ddb-b113-b8707aaa4304	demo-7e2a6d46-anna	demo-7e2a6d46-anna@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-anna	demo-7e2a6d46-anna	mitglied	f	\N	\N	2026-11-23 14:04:32.807+00	Anna	Beispiel	3032	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
910dfeb8-b423-400d-9be8-7a5c5cfcb622	demo-7e2a6d46-lehrerin	demo-7e2a6d46-lehrerin@demo.invalid	t	\N	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00	demo-7e2a6d46-lehrerin	demo-7e2a6d46-lehrerin	lehrkraft	f	\N	\N	2026-11-23 14:04:35.078+00	Laura	Lehner	3031	233	2026-11-23 15:05:02.62753+00	\N	[]	\N
cfb5e711-8e77-4323-a1f7-0b04911b0416	demo-2c3693d7-ben	demo-2c3693d7-ben@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-ben	demo-2c3693d7-ben	mitglied	f	\N	\N	\N	Ben	Huber	3049	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
4393ec19-e07a-494d-84b1-b36747a94682	demo-2c3693d7-lea	demo-2c3693d7-lea@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-lea	demo-2c3693d7-lea	mitglied	f	\N	\N	\N	Lea	Gruber	3050	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
8529148a-3ec9-4ba8-a3b4-b3af5ed96a8b	demo-2c3693d7-noah	demo-2c3693d7-noah@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-noah	demo-2c3693d7-noah	mitglied	f	\N	\N	\N	Noah	Wagner	3051	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
2efec9b5-0032-40fa-8235-f88c4570da10	demo-2c3693d7-emma	demo-2c3693d7-emma@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-emma	demo-2c3693d7-emma	mitglied	f	\N	\N	\N	Emma	Bauer	3052	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
476c74a1-cc4c-4461-b1a7-8fdfa8ae5f23	demo-2c3693d7-paul	demo-2c3693d7-paul@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-paul	demo-2c3693d7-paul	mitglied	f	\N	\N	\N	Paul	Steiner	3053	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
ab7f0bde-c00e-4f40-af34-51b41661ef5c	demo-2c3693d7-mia	demo-2c3693d7-mia@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-mia	demo-2c3693d7-mia	mitglied	f	\N	\N	\N	Mia	Hofer	3054	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
559cf43b-e53e-41b2-ac99-ada94cb3b3db	demo-2c3693d7-anna	demo-2c3693d7-anna@demo.invalid	t	\N	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00	demo-2c3693d7-anna	demo-2c3693d7-anna	mitglied	f	\N	\N	2026-11-23 14:05:16.458+00	Anna	Beispiel	3048	235	2026-11-23 15:05:02.62753+00	\N	[]	\N
692d3a93-2011-4b98-867f-3819b2dd9db7	demo-506e2c96-anna	demo-506e2c96-anna@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-anna	demo-506e2c96-anna	mitglied	f	\N	\N	\N	Anna	Beispiel	3040	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
0fdfd53b-604d-4490-9eee-b68a02a35a52	demo-506e2c96-ben	demo-506e2c96-ben@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-ben	demo-506e2c96-ben	mitglied	f	\N	\N	\N	Ben	Huber	3041	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
8c8eb327-abd9-4825-8488-b4f6f1cd16b0	demo-506e2c96-lea	demo-506e2c96-lea@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-lea	demo-506e2c96-lea	mitglied	f	\N	\N	\N	Lea	Gruber	3042	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
018358d7-9ccb-406f-a8c4-ce729b0d248a	demo-506e2c96-noah	demo-506e2c96-noah@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-noah	demo-506e2c96-noah	mitglied	f	\N	\N	\N	Noah	Wagner	3043	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
6ba929e3-d2cf-4822-be37-0ecc44b86d2b	demo-506e2c96-emma	demo-506e2c96-emma@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-emma	demo-506e2c96-emma	mitglied	f	\N	\N	\N	Emma	Bauer	3044	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
5d1c5ea7-9fb3-4b90-ae06-ef27f56374e9	demo-506e2c96-paul	demo-506e2c96-paul@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-paul	demo-506e2c96-paul	mitglied	f	\N	\N	\N	Paul	Steiner	3045	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
2034a3b0-1c27-44fa-a807-bd31636504bc	demo-506e2c96-mia	demo-506e2c96-mia@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-mia	demo-506e2c96-mia	mitglied	f	\N	\N	\N	Mia	Hofer	3046	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
866e3f76-3842-4033-9e50-e9cccf547016	demo-506e2c96-lehrerin	demo-506e2c96-lehrerin@demo.invalid	t	\N	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00	demo-506e2c96-lehrerin	demo-506e2c96-lehrerin	lehrkraft	f	\N	\N	2026-11-23 14:04:39.439+00	Laura	Lehner	3039	234	2026-11-23 15:05:02.62753+00	\N	[]	\N
b5a50748-5a8d-47ef-a48c-f349ef76e5eb	admin	chef@prepped.at	f	\N	2026-11-16 15:06:59.519361+00	2026-11-16 16:51:10.428+00	admin	admin	admin	f	\N	\N	2026-11-23 15:09:44.023+00	Chris	Admin	1001	\N	2026-11-23 15:05:02.62753+00	2026-11-23 14:10:04.973457+00	["*"]	\N
tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	schueler.c	c@x.at	f	\N	2026-11-16 17:14:51.68+00	2026-11-23 14:00:44.918+00	schueler.c	schueler.c	mitglied	f	\N	\N	2026-11-23 15:06:23.545+00	Carla	Clever	1003	\N	2026-11-23 15:05:02.62753+00	2026-11-23 14:14:22.478+00	["*"]	\N
wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	lehrer.b	b@schule.at	f	\N	2026-11-16 17:14:39.125+00	2026-11-23 14:00:52.766+00	lehrer.b	lehrer.b	lehrkraft	f	\N	\N	2026-11-23 15:06:49.981+00	Bernd	Berger	1005	\N	2026-11-23 15:05:02.62753+00	2026-11-19 08:47:56.509507+00	["*"]	\N
oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	schueler.a	a@x.at	f	\N	2026-11-16 17:14:48.838+00	2026-11-16 17:14:48.838+00	schueler.a	schueler.a	mitglied	f	\N	\N	2026-11-23 15:09:39.903+00	Anna	Albrecht	1002	\N	2026-11-23 15:05:54.145+00	2026-11-23 14:10:04.973457+00	["*"]	\N
7334eb40-59ba-47e3-9893-6f0c8e986e7b	lehrerin	lehrerin@schule.at	f	\N	2026-11-16 15:42:48.784985+00	2026-11-16 16:52:01.876+00	lehrerin	lehrerin	lehrkraft	f	\N	\N	2026-11-23 15:09:55.706+00	Lena	Lehrer	1004	\N	2026-11-23 15:05:25.906+00	2026-11-23 14:10:04.973457+00	["*"]	\N
\.


ALTER TABLE public."user" ENABLE TRIGGER ALL;

--
-- Data for Name: kurs; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.kurs DISABLE TRIGGER ALL;

COPY public.kurs (id, fach, name, erstellt_von, erstellt_am, demo_welt) FROM stdin;
3	mathematik		b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-16 17:14:48.023743+00	\N
289	chemie		910dfeb8-b423-400d-9be8-7a5c5cfcb622	2026-11-23 14:04:32.768898+00	233
290	chemie		866e3f76-3842-4033-9e50-e9cccf547016	2026-11-23 14:04:39.403572+00	234
2	mathematik		7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 17:14:45.96239+00	\N
291	chemie		88b72aa9-108f-4033-a5a4-7db0bc0cc007	2026-11-23 14:05:16.42561+00	235
\.


ALTER TABLE public.kurs ENABLE TRIGGER ALL;

--
-- Data for Name: aufgabenblatt; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.aufgabenblatt DISABLE TRIGGER ALL;

COPY public.aufgabenblatt (id, klasse_id, titel, eingabe, beispiele, frist, nach_frist, schwelle, erstellt_von, erstellt_am, kurs_id, datei_abgabe, archiviert, bonus) FROM stdin;
16	\N	HÜ Integrale 1	16.1-16.5	[{"id": "16.1", "teile": []}, {"id": "16.2", "teile": []}, {"id": "16.3", "teile": []}, {"id": "16.4", "teile": []}, {"id": "16.5", "teile": []}]	\N	verspaetet	80	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 17:14:55.540948+00	2	t	t	[]
333	380	Hausübung 12	2.14a b 2.15 2.16a-c 2.17	[{"id": "2.14", "teile": ["a", "b"]}, {"id": "2.15", "teile": []}, {"id": "2.16", "teile": ["a", "b", "c"]}, {"id": "2.17", "teile": []}]	2026-11-25 14:05:16.435+00	verspaetet	80	88b72aa9-108f-4033-a5a4-7db0bc0cc007	2026-11-23 14:05:16.42561+00	291	f	f	[]
331	378	Hausübung 12	2.14a b 2.15 2.16a-c 2.17	[{"id": "2.14", "teile": ["a", "b"]}, {"id": "2.15", "teile": []}, {"id": "2.16", "teile": ["a", "b", "c"]}, {"id": "2.17", "teile": []}]	2026-11-25 14:04:32.777+00	verspaetet	80	910dfeb8-b423-400d-9be8-7a5c5cfcb622	2026-11-23 14:04:32.768898+00	289	f	f	[]
332	379	Hausübung 12	2.14a b 2.15 2.16a-c 2.17	[{"id": "2.14", "teile": ["a", "b"]}, {"id": "2.15", "teile": []}, {"id": "2.16", "teile": ["a", "b", "c"]}, {"id": "2.17", "teile": []}]	2026-11-25 14:04:39.413+00	verspaetet	80	866e3f76-3842-4033-9e50-e9cccf547016	2026-11-23 14:04:39.403572+00	290	f	f	[]
339	\N	HÜ Funktionen	1-2	[{"id": "a1", "teile": []}, {"id": "a2", "teile": []}]	2026-11-24 03:09:38.580952+00	verspaetet	100	\N	2026-11-23 15:09:38.580952+00	2	f	f	[]
\.


ALTER TABLE public.aufgabenblatt ENABLE TRIGGER ALL;

--
-- Data for Name: abgabe; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.abgabe DISABLE TRIGGER ALL;

COPY public.abgabe (blatt_id, user_id, beispiel, verspaetet, erledigt_am) FROM stdin;
16	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	16.1	f	2026-11-16 17:14:56.078975+00
332	0fdfd53b-604d-4490-9eee-b68a02a35a52	2.14	f	2026-11-23 14:04:39.403572+00
332	0fdfd53b-604d-4490-9eee-b68a02a35a52	2.15	f	2026-11-23 14:04:39.403572+00
332	0fdfd53b-604d-4490-9eee-b68a02a35a52	2.16	f	2026-11-23 14:04:39.403572+00
332	0fdfd53b-604d-4490-9eee-b68a02a35a52	2.17	f	2026-11-23 14:04:39.403572+00
332	8c8eb327-abd9-4825-8488-b4f6f1cd16b0	2.14	f	2026-11-23 14:04:39.403572+00
332	8c8eb327-abd9-4825-8488-b4f6f1cd16b0	2.15	f	2026-11-23 14:04:39.403572+00
332	8c8eb327-abd9-4825-8488-b4f6f1cd16b0	2.16	f	2026-11-23 14:04:39.403572+00
332	018358d7-9ccb-406f-a8c4-ce729b0d248a	2.14	f	2026-11-23 14:04:39.403572+00
332	018358d7-9ccb-406f-a8c4-ce729b0d248a	2.15	f	2026-11-23 14:04:39.403572+00
332	6ba929e3-d2cf-4822-be37-0ecc44b86d2b	2.14	f	2026-11-23 14:04:39.403572+00
332	6ba929e3-d2cf-4822-be37-0ecc44b86d2b	2.15	f	2026-11-23 14:04:39.403572+00
332	5d1c5ea7-9fb3-4b90-ae06-ef27f56374e9	2.14	f	2026-11-23 14:04:39.403572+00
332	5d1c5ea7-9fb3-4b90-ae06-ef27f56374e9	2.15	f	2026-11-23 14:04:39.403572+00
332	2034a3b0-1c27-44fa-a807-bd31636504bc	2.14	f	2026-11-23 14:04:39.403572+00
332	2034a3b0-1c27-44fa-a807-bd31636504bc	2.15	f	2026-11-23 14:04:39.403572+00
332	692d3a93-2011-4b98-867f-3819b2dd9db7	2.14	f	2026-11-23 14:04:39.403572+00
332	692d3a93-2011-4b98-867f-3819b2dd9db7	2.15	f	2026-11-23 14:04:39.403572+00
332	692d3a93-2011-4b98-867f-3819b2dd9db7	2.16	f	2026-11-23 14:04:39.403572+00
331	d1076d5c-09ac-415b-b069-5733cfd8ee77	2.14	f	2026-11-23 14:04:32.768898+00
331	d1076d5c-09ac-415b-b069-5733cfd8ee77	2.15	f	2026-11-23 14:04:32.768898+00
331	d1076d5c-09ac-415b-b069-5733cfd8ee77	2.16	f	2026-11-23 14:04:32.768898+00
331	d1076d5c-09ac-415b-b069-5733cfd8ee77	2.17	f	2026-11-23 14:04:32.768898+00
331	917ddab8-49c6-4806-a32b-a78596090255	2.14	f	2026-11-23 14:04:32.768898+00
331	917ddab8-49c6-4806-a32b-a78596090255	2.15	f	2026-11-23 14:04:32.768898+00
331	917ddab8-49c6-4806-a32b-a78596090255	2.16	f	2026-11-23 14:04:32.768898+00
331	7de4d8d1-0fe5-4b50-b7ed-3f4630a68c85	2.14	f	2026-11-23 14:04:32.768898+00
331	7de4d8d1-0fe5-4b50-b7ed-3f4630a68c85	2.15	f	2026-11-23 14:04:32.768898+00
331	f4b511d3-4e62-4035-9dfa-d3417c6fc994	2.14	f	2026-11-23 14:04:32.768898+00
331	f4b511d3-4e62-4035-9dfa-d3417c6fc994	2.15	f	2026-11-23 14:04:32.768898+00
331	b90f06eb-24b0-44b9-b0f8-59a59094ee9c	2.14	f	2026-11-23 14:04:32.768898+00
331	b90f06eb-24b0-44b9-b0f8-59a59094ee9c	2.15	f	2026-11-23 14:04:32.768898+00
331	6311c9eb-285d-4c1c-9088-ffbe864e681b	2.14	f	2026-11-23 14:04:32.768898+00
331	6311c9eb-285d-4c1c-9088-ffbe864e681b	2.15	f	2026-11-23 14:04:32.768898+00
331	c1f79411-6ab6-4ddb-b113-b8707aaa4304	2.14	f	2026-11-23 14:04:32.768898+00
331	c1f79411-6ab6-4ddb-b113-b8707aaa4304	2.15	f	2026-11-23 14:04:32.768898+00
331	c1f79411-6ab6-4ddb-b113-b8707aaa4304	2.16	f	2026-11-23 14:04:32.768898+00
333	cfb5e711-8e77-4323-a1f7-0b04911b0416	2.14	f	2026-11-23 14:05:16.42561+00
333	cfb5e711-8e77-4323-a1f7-0b04911b0416	2.15	f	2026-11-23 14:05:16.42561+00
333	cfb5e711-8e77-4323-a1f7-0b04911b0416	2.16	f	2026-11-23 14:05:16.42561+00
333	cfb5e711-8e77-4323-a1f7-0b04911b0416	2.17	f	2026-11-23 14:05:16.42561+00
333	4393ec19-e07a-494d-84b1-b36747a94682	2.14	f	2026-11-23 14:05:16.42561+00
333	4393ec19-e07a-494d-84b1-b36747a94682	2.15	f	2026-11-23 14:05:16.42561+00
333	4393ec19-e07a-494d-84b1-b36747a94682	2.16	f	2026-11-23 14:05:16.42561+00
333	8529148a-3ec9-4ba8-a3b4-b3af5ed96a8b	2.14	f	2026-11-23 14:05:16.42561+00
333	8529148a-3ec9-4ba8-a3b4-b3af5ed96a8b	2.15	f	2026-11-23 14:05:16.42561+00
333	2efec9b5-0032-40fa-8235-f88c4570da10	2.14	f	2026-11-23 14:05:16.42561+00
333	2efec9b5-0032-40fa-8235-f88c4570da10	2.15	f	2026-11-23 14:05:16.42561+00
333	476c74a1-cc4c-4461-b1a7-8fdfa8ae5f23	2.14	f	2026-11-23 14:05:16.42561+00
333	476c74a1-cc4c-4461-b1a7-8fdfa8ae5f23	2.15	f	2026-11-23 14:05:16.42561+00
333	ab7f0bde-c00e-4f40-af34-51b41661ef5c	2.14	f	2026-11-23 14:05:16.42561+00
333	ab7f0bde-c00e-4f40-af34-51b41661ef5c	2.15	f	2026-11-23 14:05:16.42561+00
333	559cf43b-e53e-41b2-ac99-ada94cb3b3db	2.14	f	2026-11-23 14:05:16.42561+00
333	559cf43b-e53e-41b2-ac99-ada94cb3b3db	2.15	f	2026-11-23 14:05:16.42561+00
333	559cf43b-e53e-41b2-ac99-ada94cb3b3db	2.16	f	2026-11-23 14:05:16.42561+00
\.


ALTER TABLE public.abgabe ENABLE TRIGGER ALL;

--
-- Data for Name: abgabe_datei; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.abgabe_datei DISABLE TRIGGER ALL;

COPY public.abgabe_datei (id, blatt_id, user_id, dateiname, datei, groesse, typ, erstellt_am) FROM stdin;
1	16	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	heft.png	176d3f2f-b941-40b2-9cc6-96697c37c4e3.png	124	image/png	2026-11-16 17:14:56.146443+00
\.


ALTER TABLE public.abgabe_datei ENABLE TRIGGER ALL;

--
-- Data for Name: abgabe_frage; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.abgabe_frage DISABLE TRIGGER ALL;

COPY public.abgabe_frage (blatt_id, user_id, beispiel, text, beantwortet, aktualisiert_am) FROM stdin;
\.


ALTER TABLE public.abgabe_frage ENABLE TRIGGER ALL;

--
-- Data for Name: abgabe_kommentar; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.abgabe_kommentar DISABLE TRIGGER ALL;

COPY public.abgabe_kommentar (blatt_id, user_id, text, aktualisiert_am) FROM stdin;
\.


ALTER TABLE public.abgabe_kommentar ENABLE TRIGGER ALL;

--
-- Data for Name: account; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.account DISABLE TRIGGER ALL;

COPY public.account (id, account_id, provider_id, user_id, access_token, refresh_token, id_token, access_token_expires_at, refresh_token_expires_at, scope, password, created_at, updated_at) FROM stdin;
bc7c485b-1b0f-4a8b-b709-47246e3e71ff	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	credential	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$CycjVW+gRTo3TzO7FQVGdg$acJ3me61OasawLz9c5sRe9aPyeyxM5XGGsk3nTTw3KE	2026-11-16 15:06:59.519361+00	2026-11-16 15:06:59.519361+00
4bbe9887-ed50-4fa9-be27-c5f4dfa0b505	7334eb40-59ba-47e3-9893-6f0c8e986e7b	credential	7334eb40-59ba-47e3-9893-6f0c8e986e7b	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$1QgarmbzpG9Ya6dbGZz5DQ$BoTRNZuG+I4d8HrCE5ohp2/ijxI2LZMpuymNRdH7xbA	2026-11-16 15:42:48.784985+00	2026-11-16 15:42:48.784985+00
e3d8uQ5HWE28MQOuY1TnNL7eRq8uNqaA	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	credential	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$frynQroMzj1x65fen97QGA$fB556toIMgVEKt8SKwBqqWSx+5jruN1E+O0nTKgYpmE	2026-11-16 17:14:48.841+00	2026-11-23 14:04:29.657+00
a52f2a47-969c-4de5-ae14-c9d36d43b1c8	866e3f76-3842-4033-9e50-e9cccf547016	credential	866e3f76-3842-4033-9e50-e9cccf547016	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$5Sq8+yMx6ydW508d7Dz80A$tQU2NJjs5WgqkzP8A5Ae3ldIE7shxGhjPfGjAnUQQK8	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00
3950edfa-206d-4b23-869a-10fab5a8735c	692d3a93-2011-4b98-867f-3819b2dd9db7	credential	692d3a93-2011-4b98-867f-3819b2dd9db7	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$5Sq8+yMx6ydW508d7Dz80A$tQU2NJjs5WgqkzP8A5Ae3ldIE7shxGhjPfGjAnUQQK8	2026-11-23 14:04:39.403572+00	2026-11-23 14:04:39.403572+00
817becfc-fbf8-4857-9c17-d980dcd44a47	88b72aa9-108f-4033-a5a4-7db0bc0cc007	credential	88b72aa9-108f-4033-a5a4-7db0bc0cc007	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$QzV8pecWUsUSqxaXkuRyOA$r9iJY5qkNmoVtD9cYBjcx8yRZxKpHC+RV/CVlapf/ug	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00
cafef4a9-42fe-442b-b691-eafce1bf0f2f	559cf43b-e53e-41b2-ac99-ada94cb3b3db	credential	559cf43b-e53e-41b2-ac99-ada94cb3b3db	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$QzV8pecWUsUSqxaXkuRyOA$r9iJY5qkNmoVtD9cYBjcx8yRZxKpHC+RV/CVlapf/ug	2026-11-23 14:05:16.42561+00	2026-11-23 14:05:16.42561+00
t6aE2ewrAccfY7tY84VNnhnu9BMZ7Pk1	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	credential	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$oonzWjtLs4GNqEFhPu3uJQ$zIm8UaAfif0Qp2+e+MrQKTtQrnL1ZGgdYcGABXrbmn0	2026-11-16 17:14:39.13+00	2026-11-16 17:14:39.13+00
02ec27db-2ce2-4131-9b8c-196a818b1da6	910dfeb8-b423-400d-9be8-7a5c5cfcb622	credential	910dfeb8-b423-400d-9be8-7a5c5cfcb622	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$xURlIyw41ofs6OODXwfpEg$NAZJUpUYqa5a7wBAZ7QrvKWxRVOj/UZ8HXra4IzTR0U	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00
fb83417a-bff1-4de1-8164-b1bf4f129f0d	c1f79411-6ab6-4ddb-b113-b8707aaa4304	credential	c1f79411-6ab6-4ddb-b113-b8707aaa4304	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$xURlIyw41ofs6OODXwfpEg$NAZJUpUYqa5a7wBAZ7QrvKWxRVOj/UZ8HXra4IzTR0U	2026-11-23 14:04:32.768898+00	2026-11-23 14:04:32.768898+00
M2D5j4Y1B6yE4hJkozn1qc439sVr5DgX	tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	credential	tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	\N	\N	\N	\N	\N	\N	$argon2id$v=19$m=19456,t=2,p=1$KLgmhcXUI9Is5mwkM85FRw$7SBXmTZqVuqiRTF5JIn8WPc72vH1AkvnICxXnNJb7cI	2026-11-16 17:14:51.683+00	2026-11-23 14:05:52.4+00
\.


ALTER TABLE public.account ENABLE TRIGGER ALL;

--
-- Data for Name: besuch; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.besuch DISABLE TRIGGER ALL;

COPY public.besuch (id, tag, pfad, besucher, neu, quelle, geraet, angemeldet, erstellt_am) FROM stdin;
122	2026-11-23	/	3bf0b307022a7b2038e468e4	t		Computer	f	2026-11-23 13:59:59.195511+00
123	2026-11-23	/demo	3bf0b307022a7b2038e468e4	f		Computer	f	2026-11-23 14:00:00.571717+00
124	2026-11-23	/demo	3bf0b307022a7b2038e468e4	f		Computer	f	2026-11-23 14:00:05.140872+00
\.


ALTER TABLE public.besuch ENABLE TRIGGER ALL;

--
-- Data for Name: demo_welt; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.demo_welt DISABLE TRIGGER ALL;

COPY public.demo_welt (id, lehrer_id, schueler_id, passwort, bis, erstellt_am, beispiel) FROM stdin;
233	910dfeb8-b423-400d-9be8-7a5c5cfcb622	c1f79411-6ab6-4ddb-b113-b8707aaa4304	v1:rlnS6YQBuGuS62Hq:86qEQXD7Ikac0/BJxrR5gA==:mkQtkQwrob9OZEEwiConMSWswdAfUxjG	2026-11-23 16:04:32.769+00	2026-11-23 14:04:32.768898+00	f
234	866e3f76-3842-4033-9e50-e9cccf547016	692d3a93-2011-4b98-867f-3819b2dd9db7	v1:Z1wZWagqWANGYC0o:aGLST9ruIrx6lKvZYFIkZg==:Jbkg0RJWX7kk5Z+Jv/pma8+74oSpY3xg	2026-11-23 16:04:39.403+00	2026-11-23 14:04:39.403572+00	f
235	88b72aa9-108f-4033-a5a4-7db0bc0cc007	559cf43b-e53e-41b2-ac99-ada94cb3b3db	v1:3uIfYUSi7Rpz+LfP:iw4bU0UgHjzTHrHFiMLNeg==:4GRZjY+aOuIHt2ppOygs/RhwX7/bZoZL	2026-11-23 16:05:16.425+00	2026-11-23 14:05:16.42561+00	f
\.


ALTER TABLE public.demo_welt ENABLE TRIGGER ALL;

--
-- Data for Name: einladung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.einladung DISABLE TRIGGER ALL;

COPY public.einladung (id, token, rolle, klasse_id, email, notiz, max_nutzungen, nutzungen, gueltig_bis, widerrufen, erstellt_von, erstellt_am, zuletzt_genutzt, code, token_hash) FROM stdin;
199	v1:nvAswYOjOXm30v/2:KwKPWrnnyF+wvbLTC+Md2A==:Lkq27fcIJqRrTOK5/rg+JuYKg/fIBY+2	mitglied	15	\N		0	1	2026-12-07 14:00:33.847+00	f	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 14:00:33.848136+00	2026-11-23 14:00:41.292+00	MATHE9A	8e6f6daa6b3ad287c9a02b783931eb553e8890144fc29ec07326ee71ddf3bb55
200	v1:R8qfGa4UzYxmJV0f:TRDCq4P5CsRXdo6dM4+C5g==:FnrItrK5DknHNV0oF+wBUZCVgrVEerRP	lehrkraft	\N	\N		1	1	2026-12-07 14:00:39.687+00	f	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 14:00:39.687863+00	2026-11-23 14:00:44.915+00	KHF84KMK	567a286ed4c198dc829e3e09aac992435fc19840878a204f83250fd9ceb0a29f
10	v1:MBeaI8iEp7VgZvGZ:8J2+n1k8qVYawaH5kl5NHQ==:G4NCje1vJ1wIKi0tp0gEhRBI565vRaW7	lehrkraft	15	\N		1	0	2026-11-30 17:15:01.028+00	f	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 17:15:01.029272+00	\N	\N	671191f2287dd25519e3021d0f0221a2adf4c383c5e7778c5a71fc43a8ed76d2
201	v1:CemZvhLiHhTmqvHo:hmvI5Z9Ph2JFNdL/lE6qEg==:dyOhtKsGFobn1RyHz5IoY8GP9jm+gI6u	mitglied	15	\N	Link für 9a	0	2	2026-12-23 14:01:36.844+00	t	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 14:01:36.845849+00	2026-11-23 14:01:40.929+00	39HF6M44	4bf6fe1e2a07d7f733f7a17d175080ba24fa19ec6e19b2260774daa3612e443b
202	v1:QY8AR3pu1hwm+i/F:bRgSVvOKBS/BjFZp15Ug8Q==:snSsdaaxUji9XOOojCI2S3uwzKitHJ2u	mitglied	15	\N	Link für 9a	0	0	2026-12-23 14:01:48.422+00	t	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 14:01:48.42287+00	\N	CSTZ7GKM	fc03d9eeb6dfa0219b483919dd7d1cc761009dc0f4240e98d1d7a3d07f4a872d
203	v1:ArGtM2yaz8qBLhr3:nOYTMJLMN+R3kwI2KIjWbA==:kBA8+5j6TlF9D+SqcpaK4yDggWkFAz3g	lehrkraft	\N	\N		1	0	2026-12-07 14:04:23.767+00	f	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 14:04:23.767793+00	\N	MJJHDEVJ	5d5ba94ecf5c1024b7fd886074f0829934a9a0c52296ba1b3f478a04173af475
9	v1:qckqQZgqyOSYE/VC:Yrq6S7arJl73tGU9P3ZOCQ==:a7rwVSwV7iPGWKj6z3D099lxlsrD1Frf	lehrkraft	\N	\N		1	1	2026-11-30 17:14:38.512+00	f	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-16 17:14:38.512833+00	2026-11-16 17:14:39.092+00	\N	094098f070c3508e06f71f503043f37d46ab397b82ff6b23435aad3c4e867ee1
\.


ALTER TABLE public.einladung ENABLE TRIGGER ALL;

--
-- Data for Name: einstellung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.einstellung DISABLE TRIGGER ALL;

COPY public.einstellung (schluessel, wert, aktualisiert_am) FROM stdin;
klassen_code	ALLGEMEIN1	2026-11-16 15:42:48.867509+00
tutor_tageslimit	20	2026-11-23 14:03:14.276+00
erinnerungen	{"pruefung":true,"abgabe":true,"lehrkraft":true,"mitteilung":true}	2026-11-23 14:03:19.15+00
ki_konfig	{"modell":"claude-haiku-5-5","maxTokens":1500,"effort":"low","modellSeiten":"claude-opus-5-5","budgetLehrkraft":5,"budgetSchueler":1,"effortSeiten":"high","modellTermine":"","kontextZeichen":160000,"verlauf":6,"websuche":true,"websucheSeiten":[]}	2026-11-23 15:06:27.697+00
tts_konfig	{"aktiv":true,"modell":"eleven_v4","stimmeA":"stimmeLehrerin01","stimmeAName":"Anna","stimmeB":"stimmeSchueler02","stimmeBName":"Ben","preisProTausend":0.2,"ausdruck":"lebendig"}	2026-11-23 14:10:32.039+00
mail_admin_empfaenger	chef@prepped.at	2026-11-16 16:52:23.764123+00
mail_konfig	{"host": "127.0.0.1", "port": 2525, "aktiv": true, "adresse": "http://localhost:3000", "absender": "du@prepped.at", "benutzer": "du@prepped.at", "antwortAn": "", "absenderName": "Prepped", "verschluesselung": "keine"}	2026-11-16 16:51:12.493134+00
banner	{"text":"","art":"info","bis":null}	2026-11-23 13:57:09.014+00
monatsbericht_aktiv	ja	2026-11-23 14:10:54.217+00
zeitplan_letzter_lauf	2026-11-23T15:24:29.899Z	2026-11-23 15:24:29.899+00
hosting_anbieter	Oracle Cloud Infrastructure (Oracle Corporation), Rechenzentrum Frankfurt am Main, Deutschland	2026-11-23 14:09:39.711+00
ki_region		2026-11-23 14:09:39.712+00
monatsbericht_letzter_monat	2026-10	2026-11-19 11:07:13.294+00
mail_passwort	v1:ILlud3vylu/sbEY9:X4bSo4vYMVxAGs+9GKkD8Q==:oneyNuYI/0ko	2026-11-16 16:51:12.49649+00
ki_api_key	v1:zG61Bmdz4s2klm7b:SYtSvouaStRK/Jdb4WF+cA==:T6ZjdTxmiEvMv0ghESL8YhkOC0LfNuqm	2026-11-16 16:51:17.222161+00
tts_api_key	v1:PKx056Pu7zQrbHFU:yeq+ahy5JuOdRd/T22QGqA==:zAGLIsg9jgPA8jOuMJbADssKUKkJR4kKqQVTbpMNI/LVp7p1alRC	2026-11-23 14:10:32.047+00
\.


ALTER TABLE public.einstellung ENABLE TRIGGER ALL;

--
-- Data for Name: erinnerung_versand; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.erinnerung_versand DISABLE TRIGGER ALL;

COPY public.erinnerung_versand (id, art, bezug_id, user_id, stufe, gesendet_am) FROM stdin;
2355	pruefung	627	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	7	2026-11-23 15:09:45.203298+00
2356	lehrkraft	627	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7	2026-11-23 15:09:45.216083+00
2357	pruefung	626	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	3	2026-11-23 15:09:45.226934+00
2358	lehrkraft	626	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7	2026-11-23 15:09:45.232601+00
2359	admin	626		7	2026-11-23 15:09:45.235296+00
2370	abgabe	339	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	1	2026-11-23 15:09:50.229889+00
\.


ALTER TABLE public.erinnerung_versand ENABLE TRIGGER ALL;

--
-- Data for Name: fach_info; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.fach_info DISABLE TRIGGER ALL;

COPY public.fach_info (slug, name, erstellt_von, erstellt_am) FROM stdin;
\.


ALTER TABLE public.fach_info ENABLE TRIGGER ALL;

--
-- Data for Name: fehlerheft; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.fehlerheft DISABLE TRIGGER ALL;

COPY public.fehlerheft (id, user_id, schluessel, quelle, thema_id, titel, frage, deine, loesung, block, wie_oft, erledigt, erstellt_am, aktualisiert_am, fehlerart, tipps) FROM stdin;
\.


ALTER TABLE public.fehlerheft ENABLE TRIGGER ALL;

--
-- Data for Name: kalender_token; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.kalender_token DISABLE TRIGGER ALL;

COPY public.kalender_token (user_id, token, erstellt_am, zuletzt_abgerufen, token_hash) FROM stdin;
tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	v1:5DNN1VMLNjDhg4yD:yiZwjkpcZ/Kw0yD97ZLpyw==:4QdEWj4VgS79g5zuoUtGH761nR+wS9wnECn4jawIk2s=	2026-11-23 13:59:03.712947+00	2026-11-23 13:59:03.798+00	a85c1426b379430f724a73b688debdfdbaa5c6b6909d8b64e2af6fbc9843c23e
oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	v1:m6CczrlBCsPIwkOp:WS5JIJ6E5gvC4Z4co/c7KQ==:2qwfH4HL7FvJPUt5vNilIysTnbxPNWOZhhqbfigQ56M=	2026-11-23 14:04:19.836+00	2026-11-23 14:04:21.412+00	eac2ec8aa79fbbd54c93ff78342c2723223224dd9b7bca6cd20349db97bb8036
\.


ALTER TABLE public.kalender_token ENABLE TRIGGER ALL;

--
-- Data for Name: stoff_seite; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.stoff_seite DISABLE TRIGGER ALL;

COPY public.stoff_seite (id, thema_id, slug, titel, beschreibung, ordner, reihenfolge, sichtbar, bloecke, erstellt_von, aktualisiert_von, erstellt_am, aktualisiert_am) FROM stdin;
67	mathematik/lineare-funktionen	lineare-funktionen-14	Lineare Funktionen	Alles zu k und d		140	f	[{"id": "cwcjd967", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "76qrfddw", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "r7s9ifex", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "tyzkf28l", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "839qe5vr", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "d9526tiz", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 20:05:23.725618+00	2026-11-17 20:05:23.725618+00
122	mathematik/lineare-funktionen	lineare-funktionen-19	Lineare Funktionen	Alles zu k und d		190	f	[{"id": "6o7uua9n", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "rif5fs9u", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "ec687mli", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "v7fzv7uc", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "6ci1q1mh", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "n61b784a", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 22:52:44.030588+00	2026-11-17 22:52:44.030588+00
166	mathematik/lineare-funktionen	lineare-funktionen-23	Lineare Funktionen	Alles zu k und d		230	f	[{"id": "t48u6sgl", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "25ipp46c", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "jxu2xvwy", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "2unokq6g", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "139apic0", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "gvdni2lj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:41:44.351682+00	2026-11-17 23:41:44.351682+00
386	mathematik/lineare-funktionen	lineare-funktionen-41	Lineare Funktionen	Alles zu k und d		420	f	[{"id": "xbh1gccc", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "t1oue2ph", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "pzd3623c", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "anqwdrdr", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "t2djd646", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "sp9dsxox", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 11:04:14.698449+00	2026-11-20 11:04:14.698449+00
177	mathematik/lineare-funktionen	lineare-funktionen-24	Lineare Funktionen	Alles zu k und d		240	f	[{"id": "y61p2pgg", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "6124tuq8", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "1yce6w2q", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "holtm6md", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "vvxivm5y", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "2e8udn87", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:05:53.37101+00	2026-11-18 08:05:53.37101+00
254	mathematik/lineare-funktionen	lineare-funktionen-31	Lineare Funktionen	Alles zu k und d		310	f	[{"id": "qg2frk3f", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "bptxf9ho", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "blg7jokd", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "46rl79tz", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "q5h76dn1", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "dcw0bphb", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 18:21:27.256283+00	2026-11-18 18:21:27.256283+00
7	mathematik/lineare-funktionen	lineare-funktionen-3	Lineare Funktionen	Alles zu k und d		30	f	[{"id": "n0ef1n3u", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "whpvp18o", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "4tg67s26", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "qrqv14jo", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "kwiis12x", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "efm4e7t8", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 20:03:49.214613+00	2026-11-16 20:03:49.214613+00
78	mathematik/lineare-funktionen	lineare-funktionen-15	Lineare Funktionen	Alles zu k und d		150	f	[{"id": "ttj9kzmg", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "sb4ut0wc", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "h4lks21u", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "xhh3r1gj", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "ybuorb3o", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "1qfeo4l6", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 20:47:08.089095+00	2026-11-17 20:47:08.089095+00
8	mathematik/lineare-funktionen	lineare-funktionen-4	Lineare Funktionen	Alles zu k und d		40	f	[{"id": "q3onk55g", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "uabwwyfq", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "6g2t35aa", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "iojh65m5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "106dm7zb", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "rl5yztdz", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 20:06:29.91027+00	2026-11-16 20:06:29.91027+00
6	mathematik/lineare-funktionen	lineare-funktionen-2	Lineare Funktionen	Alles zu k und d		20	f	[{"id": "cbu1bxt8", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "vian2kiw", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "u8hmcnih", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "jazsuazb", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "jzjn55h3", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "vtpaa903", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 19:57:46.892423+00	2026-11-16 19:57:46.892423+00
188	mathematik/lineare-funktionen	lineare-funktionen-25	Lineare Funktionen	Alles zu k und d		250	f	[{"id": "i9qml643", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "jpgqjq81", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "0lyxisp0", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "p1qaxiib", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "fl0etcym", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "axidbh56", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:16:00.233983+00	2026-11-18 08:16:00.233983+00
210	mathematik/lineare-funktionen	lineare-funktionen-27	Lineare Funktionen	Alles zu k und d		270	f	[{"id": "se9hjafy", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "cpdlqyql", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "axloigwz", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "8ik6cb9n", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "vo9ho22t", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "zkfrvn2r", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:51:48.210513+00	2026-11-18 08:51:48.210513+00
221	mathematik/lineare-funktionen	lineare-funktionen-28	Lineare Funktionen	Alles zu k und d		280	f	[{"id": "64e3hql8", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "sptz7nwc", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "luqyidti", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "mssgkbsv", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "4gl5rkx9", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "e9jpu4eo", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 09:13:40.267594+00	2026-11-18 09:13:40.267594+00
9	mathematik/lineare-funktionen	lineare-funktionen-5	Lineare Funktionen	Alles zu k und d		50	f	[{"id": "ekobmdpq", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "8rrpsai4", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "aa2wrr23", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "8m99kikb", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "szcbtu5j", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "2icffql6", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 20:30:47.282244+00	2026-11-16 20:30:47.282244+00
349	mathematik/lineare-funktionen	lineare-funktionen-38	Lineare Funktionen	Alles zu k und d		380	f	[{"id": "m5v46irl", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "8stgpp0g", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "k5zlu09c", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "h71yg597", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "1jkbmbnx", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "lixdprji", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 18:32:31.942898+00	2026-11-19 18:32:31.942898+00
10	mathematik/lineare-funktionen	lineare-funktionen-6	Lineare Funktionen	Alles zu k und d		60	f	[{"id": "c4zw2t5o", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "n6r87gif", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "2kvwr0hb", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "sv4umnzb", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "nhcmyvn0", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "o0ijfqq0", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 20:34:38.352409+00	2026-11-16 20:34:38.352409+00
265	mathematik/lineare-funktionen	lineare-funktionen-32	Lineare Funktionen	Alles zu k und d		320	f	[{"id": "44rxfjno", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "j2r8m7fq", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kcp70l8p", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "2z4iznop", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "t1bz92ga", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "nv0wjue8", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 20:21:14.395032+00	2026-11-18 20:21:14.395032+00
350	mathematik/lineare-funktionen	p43-lernkarten	P43 Lernkarten	Alles zu k und d		390	f	[{"id": "ltuvcnrs", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "kzh6y47t", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "rzizvzzr", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "y79vbb7x", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "cd2u28ok", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "duodvw2n", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 18:32:33.598046+00	2026-11-19 18:32:33.598046+00
99	mathematik/lineare-funktionen	lineare-funktionen-16	Lineare Funktionen	Alles zu k und d		160	f	[{"id": "zbu6cihs", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "ewoyfxb9", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "uzasxcjf", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "yu40tlo4", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "76ikhz6f", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "ldjl4xcf", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 21:35:01.641521+00	2026-11-17 21:35:01.641521+00
484	mathematik/lineare-funktionen	lineare-funktionen-47	Lineare Funktionen	Alles zu k und d		480	f	[{"id": "azk86zvt", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "2ae1qqee", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "injdz7cj", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7h6t09yd", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "pjis3e2o", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "e5oqehbe", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 13:59:52.445051+00	2026-11-23 13:59:52.445051+00
11	mathematik/lineare-funktionen	lineare-funktionen-7	Lineare Funktionen	Alles zu k und d		70	f	[{"id": "rs7qhdtq", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "ik5c5u56", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "5edhzy1s", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "a5pzyzxw", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "6yn78yra", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "e26gptyk", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 20:59:49.283878+00	2026-11-16 20:59:49.283878+00
12	mathematik/lineare-funktionen	lineare-funktionen-8	Lineare Funktionen	Alles zu k und d		80	f	[{"id": "iqexaht5", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "ku8ag5mh", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "iqzr67oa", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "52f2os5r", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "6rqvekkr", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "j43ciql8", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 21:29:34.742844+00	2026-11-16 21:29:34.742844+00
14	mathematik/lineare-funktionen	lineare-funktionen-10	Lineare Funktionen	Alles zu k und d		100	f	[{"id": "9gl22c4y", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "0djll8b6", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "p6z8qvk1", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "v6hag1ua", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "z23v6d7j", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "vmu910q7", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 07:45:41.67821+00	2026-11-17 07:45:41.67821+00
13	mathematik/lineare-funktionen	lineare-funktionen-9	Lineare Funktionen	Alles zu k und d		90	f	[{"id": "vjbh3eji", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "afjzwhm2", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "au4k8n5e", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "4twjmo59", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "aw6ea7yy", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "tl4p2ut3", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 07:43:41.498055+00	2026-11-17 07:43:41.498055+00
5	mathematik/lineare-funktionen	lineare-funktionen	Geänderte Seite	Alles zu k und d		10	t	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}, {"id": "xb3w4rm7", "typ": "link", "url": "https://share.goodnotes.com/s/AbC123xyz", "text": "Das Heft aus der Stunde", "titel": "Mitschrift Stunde 3"}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 17:49:48.690299+00	2026-11-23 15:04:52.607+00
506	mathematik/lineare-funktionen	lineare-funktionen-48	Lineare Funktionen	Alles zu k und d		490	f	[{"id": "13xu2w9r", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "8us90yee", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "mpic3fym", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "djq7ixeo", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "xkd7xwpa", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "r2kat4f8", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 14:22:09.316869+00	2026-11-23 14:22:09.316869+00
15	mathematik/lineare-funktionen	lineare-funktionen-11	Lineare Funktionen	Alles zu k und d		110	f	[{"id": "41qt55u8", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "vc7d8qod", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "k0391alt", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "5udbzyym", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "xn25aotr", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "wbsokyqn", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 07:46:28.455566+00	2026-11-17 07:46:28.455566+00
16	mathematik/lineare-funktionen	lineare-funktionen-12	Lineare Funktionen	Alles zu k und d		120	f	[{"id": "4yl1ztjn", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "hj1ovvq1", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "xfouenqy", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "qtggo962", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "ndpdc2ib", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "xu0il5pg", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 11:19:22.850182+00	2026-11-17 11:19:22.850182+00
232	mathematik/lineare-funktionen	lineare-funktionen-29	Lineare Funktionen	Alles zu k und d		290	f	[{"id": "rjp3al74", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "wgkhtmot", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "lhp1vqkj", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "p2fxvw2u", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "t8kt5umj", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "pvtgf3u3", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 09:57:24.742419+00	2026-11-18 09:57:24.742419+00
31	mathematik/lineare-funktionen	lineare-funktionen-13	Lineare Funktionen	Alles zu k und d		130	f	[{"id": "rvmrd3j9", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "nn80wa97", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "x2og5iyx", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "jr5oa4mq", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "h7gfwenf", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "k27dymtl", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 18:47:51.966128+00	2026-11-17 18:47:51.966128+00
437	mathematik/lineare-funktionen	lineare-funktionen-44	Lineare Funktionen	Alles zu k und d		450	f	[{"id": "nt4b6pbb", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "zctddec2", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "t9p7bp41", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "zgvgt7lc", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "3ikgum1q", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "urlu9q21", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 11:20:42.496334+00	2026-11-23 11:20:42.496334+00
100	mathematik/lineare-funktionen	lineare-funktionen-17	Lineare Funktionen	Alles zu k und d		170	f	[{"id": "j5l70lh7", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "lp3elvhg", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "01ymvrcj", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "c0xmle8g", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "pa39a992", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "4j02f3o0", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 22:02:06.472494+00	2026-11-17 22:02:06.472494+00
199	mathematik/lineare-funktionen	lineare-funktionen-26	Lineare Funktionen	Alles zu k und d		260	f	[{"id": "40qwde45", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "vher21b4", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "s81xsxyg", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "ndi3dxdk", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "a7gfr1z7", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "fatnuuj6", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:28:39.967313+00	2026-11-18 08:28:39.967313+00
133	mathematik/lineare-funktionen	lineare-funktionen-20	Lineare Funktionen	Alles zu k und d		200	f	[{"id": "vzv25vlt", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "5rm15j2p", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "jymiho9w", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "w9a6xjjm", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "5o538zu4", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "nbjc99jo", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:03:28.117494+00	2026-11-17 23:03:28.117494+00
155	mathematik/lineare-funktionen	lineare-funktionen-22	Lineare Funktionen	Alles zu k und d		220	f	[{"id": "osaqss1e", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "g5wl1ekv", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "78pih2la", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "e74zrwq6", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wd16p7wb", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "yurz8gf2", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:30:56.141666+00	2026-11-17 23:30:56.141666+00
243	mathematik/lineare-funktionen	lineare-funktionen-30	Lineare Funktionen	Alles zu k und d		300	f	[{"id": "ja8z34uq", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "37ouowyi", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "ezi3zybn", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "9gwhyfnt", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "4ad3a4if", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "b29ndhwx", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 10:11:01.188475+00	2026-11-18 10:11:01.188475+00
111	mathematik/lineare-funktionen	lineare-funktionen-18	Lineare Funktionen	Alles zu k und d		180	f	[{"id": "dvxsl6ej", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "meub6y10", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "ced6e88z", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "q4nw3dbl", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "ypz85amd", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "c21phaen", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 22:20:38.068668+00	2026-11-17 22:20:38.068668+00
269	mathematik/lineare-funktionen	lineare-funktionen-33	Lineare Funktionen	Alles zu k und d		330	f	[{"id": "s971pu9r", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "ls80kxlu", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "ozwqefj1", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "y7v0m6l7", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "hw5otynf", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "ynod25nw", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 20:34:51.356438+00	2026-11-18 20:34:51.356438+00
466	mathematik/lineare-funktionen	lineare-funktionen-46	Lineare Funktionen	Alles zu k und d		470	f	[{"id": "ti9m9io1", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "hnhwkqq6", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "oom2431z", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "hktpjzsd", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "l5buws6m", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "tze4tsh6", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 12:09:57.403123+00	2026-11-23 12:09:57.403123+00
144	mathematik/lineare-funktionen	lineare-funktionen-21	Lineare Funktionen	Alles zu k und d		210	f	[{"id": "e3q1bmqd", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "loxztij7", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "4blnmf40", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "p22zud4q", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "i7s7m24v", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "9du0wr7v", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:17:27.514047+00	2026-11-17 23:17:27.514047+00
418	mathematik/lineare-funktionen	lineare-funktionen-43	Lineare Funktionen	Alles zu k und d		440	f	[{"id": "bigrl0ra", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1j700hcm", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "n7f1coq4", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "uf4ans2j", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "l2nsjd3c", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "qlu8w1so", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 12:29:29.844556+00	2026-11-20 12:29:29.844556+00
287	mathematik/lineare-funktionen	lineare-funktionen-34	Lineare Funktionen	Alles zu k und d		340	f	[{"id": "nb9exc91", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "kikydwbq", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "a44vra5y", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "p73dsy1v", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "q2fjzrjq", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "u28y4m5x", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 07:42:58.882762+00	2026-11-19 07:42:58.882762+00
518	mathematik/lineare-funktionen	lineare-funktionen-49	Lineare Funktionen	Alles zu k und d		500	f	[{"id": "nex44e0x", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "gj63blpx", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "hgmof8f0", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "b7pnkmhz", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "o6pi23hq", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "6xbellxt", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 15:04:59.433628+00	2026-11-23 15:04:59.433628+00
364	mathematik/lineare-funktionen	lineare-funktionen-39	Lineare Funktionen	Alles zu k und d		400	f	[{"id": "ywpcb8gw", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "iaun9me5", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "6equr86d", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "94x7dr73", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "ps55v3u9", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "eom3m4qi", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 18:45:51.339725+00	2026-11-19 18:45:51.339725+00
298	mathematik/lineare-funktionen	lineare-funktionen-35	Lineare Funktionen	Alles zu k und d		350	f	[{"id": "xut4caru", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "vvnzdnkz", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "e8agitiy", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "4lg2kgkm", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "gxz89rq4", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "f7fnn4p4", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 08:57:22.433717+00	2026-11-19 08:57:22.433717+00
402	mathematik/lineare-funktionen	lineare-funktionen-42	Lineare Funktionen	Alles zu k und d		430	f	[{"id": "pqg09xia", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "8nhtiw5n", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "ttiv9vu5", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "qsh0v5ke", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "lhr77jx1", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "yftj8twr", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 11:31:40.009874+00	2026-11-20 11:31:40.009874+00
519	chemie/kohlenwasserstoffe	vorschlag-test	Vorschlag-Test			100	t	[{"id": "a1", "md": "Neuer, besserer Text", "typ": "text"}]	\N	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 15:05:20.148423+00	2026-11-23 15:05:24.343+00
521	mathematik/flaechen-unter-kurven	lineare-funktionen	Lineare Funktionen	Alles zu k und d		10	t	[{"id": "6ew4awyg", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "83kpguxj", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "q7ues43s", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "pnpwgvpf", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "lukt2xsl", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "i4s4q3jr", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 15:05:35.844903+00	2026-11-23 15:05:35.844903+00
522	mathematik/flaechen-unter-kurven	lineare-funktionen-2	Lineare Funktionen	Alles zu k und d		20	t	[{"id": "hrete7oq", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "vj4nfa5n", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "9birev0p", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "a7hljvxe", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "3cdn6mmp", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "tdlv1orl", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 15:05:37.47234+00	2026-11-23 15:05:37.47234+00
447	mathematik/lineare-funktionen	lineare-funktionen-45	Lineare Funktionen	Alles zu k und d		460	f	[{"id": "eq9xoomq", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "l4cnd7d2", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "q8o7wp11", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "wqtbuz2v", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "eaw1vg3t", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "zrbo0aj6", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 11:27:04.747487+00	2026-11-23 11:27:04.747487+00
520	mathematik/integralrechnung	lineare-funktionen	Lineare Funktionen	Alles zu k und d		10	t	[{"id": "yanusl3q", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "jepg4clc", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "442bpiv9", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "ay3xuo64", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "z99m9913", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "f0v8kp41", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 15:05:34.208179+00	2026-11-23 15:05:34.208179+00
309	mathematik/lineare-funktionen	lineare-funktionen-36	Lineare Funktionen	Alles zu k und d		360	f	[{"id": "jgm5uko2", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "b9b1jyc0", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "v2gj36uz", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "o4mgitsk", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "z3k73eqa", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "053oq190", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 09:50:12.429355+00	2026-11-19 09:50:12.429355+00
371	mathematik/lineare-funktionen	lineare-funktionen-40	Lineare Funktionen	Alles zu k und d		410	f	[{"id": "cp0h6bc2", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "l7q1awi5", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "twxazo8r", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "v57ntzhl", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "aj54ute4", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "342kpwhv", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 10:48:57.72905+00	2026-11-20 10:48:57.72905+00
332	mathematik/lineare-funktionen	lineare-funktionen-37	Lineare Funktionen	Alles zu k und d		370	f	[{"id": "adnnco9m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "0ovzrstv", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "29wjslft", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "ik7j9b85", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "0of17k00", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "tp1y4rl0", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}]	7334eb40-59ba-47e3-9893-6f0c8e986e7b	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 11:11:56.855253+00	2026-11-19 11:11:56.855253+00
\.


ALTER TABLE public.stoff_seite ENABLE TRIGGER ALL;

--
-- Data for Name: ki_auftrag; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.ki_auftrag DISABLE TRIGGER ALL;

COPY public.ki_auftrag (id, user_id, art, thema_id, seite_id, vorlage, auftrag, material_ids, status, ergebnis, fehler, erstellt_am, fertig_am) FROM stdin;
343	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	neu	mathematik/flaechen-unter-kurven-2	\N	probetest	Test wie die Schularbeit	[375]	fehler	\N	Das hat nicht geklappt. Bitte versuch es nochmal. (Fehler-Nr. WABFF3)	2026-11-20 10:36:24.906357+00	2026-11-20 10:36:29.794+00
479	7334eb40-59ba-47e3-9893-6f0c8e986e7b	neu	mathematik/lineare-funktionen	518	stoff	Aus dem GoodNotes-Heft bitte.	[543, 542]	uebernommen	{"titel": "Lineare Funktionen", "bloecke": [{"id": "nex44e0x", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "gj63blpx", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "hgmof8f0", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "b7pnkmhz", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "o6pi23hq", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "6xbellxt", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}], "hinweis": "Seite 2 war unscharf. Material „heft“ (heft.goodnotes): die KI hat 2 eingebettete PDFs/Bilder gelesen. Handschrift darin nur, wenn du als PDF exportierst. Material „nurhand“ (nurhand.goodnotes): darin ist nur Handschrift, die kann die KI so nicht lesen. Tipp: in GoodNotes als PDF exportieren und das hochladen.", "beschreibung": "Alles zu k und d"}	\N	2026-11-23 15:04:57.66052+00	2026-11-23 15:04:59.436+00
341	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	neu	mathematik/integralrechnung	\N	uebungen	Stammfunktionen üben	[375]	fehler	\N	Das hat nicht geklappt. Bitte versuch es nochmal. (Fehler-Nr. ARZ7ST)	2026-11-20 10:36:24.896553+00	2026-11-20 10:36:26.529+00
342	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	neu	mathematik/flaechen-unter-kurven-2	\N	stoff	Fläche zwischen Graph und x-Achse	[375]	fehler	\N	Das hat nicht geklappt. Bitte versuch es nochmal. (Fehler-Nr. K73L8J)	2026-11-20 10:36:24.904266+00	2026-11-20 10:36:28.162+00
481	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	neu	mathematik/flaechen-unter-kurven	521	stoff	Fläche zwischen Graph und x-Achse\nDer Stoff ist für: 1. Schularbeit.	[544]	uebernommen	{"titel": "Lineare Funktionen", "bloecke": [{"id": "6ew4awyg", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "83kpguxj", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "q7ues43s", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "pnpwgvpf", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "lukt2xsl", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "i4s4q3jr", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}], "hinweis": "Seite 2 war unscharf.", "beschreibung": "Alles zu k und d"}	\N	2026-11-23 15:05:32.545816+00	2026-11-23 15:05:35.845+00
482	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	neu	mathematik/flaechen-unter-kurven	522	probetest	Test wie die Schularbeit\nDer Stoff ist für: 1. Schularbeit.	[544]	uebernommen	{"titel": "Lineare Funktionen", "bloecke": [{"id": "hrete7oq", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "vj4nfa5n", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "9birev0p", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "a7hljvxe", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "3cdn6mmp", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "tdlv1orl", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}], "hinweis": "Seite 2 war unscharf.", "beschreibung": "Alles zu k und d"}	\N	2026-11-23 15:05:32.547883+00	2026-11-23 15:05:37.473+00
480	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	neu	mathematik/integralrechnung	520	uebungen	Stammfunktionen üben\nDer Stoff ist für: 1. Schularbeit.	[544]	uebernommen	{"titel": "Lineare Funktionen", "bloecke": [{"id": "yanusl3q", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "jepg4clc", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "442bpiv9", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "ay3xuo64", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "z99m9913", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "f0v8kp41", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "tipps": [], "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}], "hinweis": "Seite 2 war unscharf.", "beschreibung": "Alles zu k und d"}	\N	2026-11-23 15:05:32.519105+00	2026-11-23 15:05:34.209+00
\.


ALTER TABLE public.ki_auftrag ENABLE TRIGGER ALL;

--
-- Data for Name: ki_einwilligung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.ki_einwilligung DISABLE TRIGGER ALL;

COPY public.ki_einwilligung (user_id, version, erteilt_am) FROM stdin;
b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-12-03	2026-11-18 18:20:27.428+00
tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	2026-12-03	2026-11-18 18:23:25.692+00
oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	2026-12-03	2026-11-18 18:20:48.673+00
\.


ALTER TABLE public.ki_einwilligung ENABLE TRIGGER ALL;

--
-- Data for Name: klassen_mitglied; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.klassen_mitglied DISABLE TRIGGER ALL;

COPY public.klassen_mitglied (klasse_id, user_id, rolle, von_lehrkraft_angelegt, erstellt_am) FROM stdin;
378	910dfeb8-b423-400d-9be8-7a5c5cfcb622	lehrkraft	f	2026-11-23 14:04:32.768898+00
378	c1f79411-6ab6-4ddb-b113-b8707aaa4304	schueler	f	2026-11-23 14:04:32.768898+00
378	d1076d5c-09ac-415b-b069-5733cfd8ee77	schueler	f	2026-11-23 14:04:32.768898+00
378	917ddab8-49c6-4806-a32b-a78596090255	schueler	f	2026-11-23 14:04:32.768898+00
378	7de4d8d1-0fe5-4b50-b7ed-3f4630a68c85	schueler	f	2026-11-23 14:04:32.768898+00
378	f4b511d3-4e62-4035-9dfa-d3417c6fc994	schueler	f	2026-11-23 14:04:32.768898+00
378	b90f06eb-24b0-44b9-b0f8-59a59094ee9c	schueler	f	2026-11-23 14:04:32.768898+00
378	6311c9eb-285d-4c1c-9088-ffbe864e681b	schueler	f	2026-11-23 14:04:32.768898+00
379	866e3f76-3842-4033-9e50-e9cccf547016	lehrkraft	f	2026-11-23 14:04:39.403572+00
379	692d3a93-2011-4b98-867f-3819b2dd9db7	schueler	f	2026-11-23 14:04:39.403572+00
379	0fdfd53b-604d-4490-9eee-b68a02a35a52	schueler	f	2026-11-23 14:04:39.403572+00
379	8c8eb327-abd9-4825-8488-b4f6f1cd16b0	schueler	f	2026-11-23 14:04:39.403572+00
379	018358d7-9ccb-406f-a8c4-ce729b0d248a	schueler	f	2026-11-23 14:04:39.403572+00
379	6ba929e3-d2cf-4822-be37-0ecc44b86d2b	schueler	f	2026-11-23 14:04:39.403572+00
379	5d1c5ea7-9fb3-4b90-ae06-ef27f56374e9	schueler	f	2026-11-23 14:04:39.403572+00
379	2034a3b0-1c27-44fa-a807-bd31636504bc	schueler	f	2026-11-23 14:04:39.403572+00
380	88b72aa9-108f-4033-a5a4-7db0bc0cc007	lehrkraft	f	2026-11-23 14:05:16.42561+00
380	559cf43b-e53e-41b2-ac99-ada94cb3b3db	schueler	f	2026-11-23 14:05:16.42561+00
380	cfb5e711-8e77-4323-a1f7-0b04911b0416	schueler	f	2026-11-23 14:05:16.42561+00
380	4393ec19-e07a-494d-84b1-b36747a94682	schueler	f	2026-11-23 14:05:16.42561+00
380	8529148a-3ec9-4ba8-a3b4-b3af5ed96a8b	schueler	f	2026-11-23 14:05:16.42561+00
380	2efec9b5-0032-40fa-8235-f88c4570da10	schueler	f	2026-11-23 14:05:16.42561+00
380	476c74a1-cc4c-4461-b1a7-8fdfa8ae5f23	schueler	f	2026-11-23 14:05:16.42561+00
380	ab7f0bde-c00e-4f40-af34-51b41661ef5c	schueler	f	2026-11-23 14:05:16.42561+00
15	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	lehrkraft	f	2026-11-16 17:14:37.750364+00
16	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	lehrkraft	f	2026-11-16 17:14:38.074321+00
15	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	schueler	f	2026-11-16 17:14:48.857307+00
16	tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	schueler	f	2026-11-16 17:14:51.697338+00
\.


ALTER TABLE public.klassen_mitglied ENABLE TRIGGER ALL;

--
-- Data for Name: kurs_klasse; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.kurs_klasse DISABLE TRIGGER ALL;

COPY public.kurs_klasse (kurs_id, klasse_id) FROM stdin;
3	16
289	378
290	379
2	15
291	380
\.


ALTER TABLE public.kurs_klasse ENABLE TRIGGER ALL;

--
-- Data for Name: kurs_lehrkraft; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.kurs_lehrkraft DISABLE TRIGGER ALL;

COPY public.kurs_lehrkraft (kurs_id, user_id) FROM stdin;
2	7334eb40-59ba-47e3-9893-6f0c8e986e7b
3	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5
289	910dfeb8-b423-400d-9be8-7a5c5cfcb622
290	866e3f76-3842-4033-9e50-e9cccf547016
291	88b72aa9-108f-4033-a5a4-7db0bc0cc007
\.


ALTER TABLE public.kurs_lehrkraft ENABLE TRIGGER ALL;

--
-- Data for Name: kurs_mitteilung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.kurs_mitteilung DISABLE TRIGGER ALL;

COPY public.kurs_mitteilung (id, kurs_id, text, von_id, per_mail, erstellt_am) FROM stdin;
362	289	Willkommen! Am Dienstag ist die Schularbeit – Taschenrechner nicht vergessen.	910dfeb8-b423-400d-9be8-7a5c5cfcb622	f	2026-11-23 14:04:32.768898+00
363	290	Willkommen! Am Dienstag ist die Schularbeit – Taschenrechner nicht vergessen.	866e3f76-3842-4033-9e50-e9cccf547016	f	2026-11-23 14:04:39.403572+00
364	291	Willkommen! Am Dienstag ist die Schularbeit – Taschenrechner nicht vergessen.	88b72aa9-108f-4033-a5a4-7db0bc0cc007	f	2026-11-23 14:05:16.42561+00
\.


ALTER TABLE public.kurs_mitteilung ENABLE TRIGGER ALL;

--
-- Data for Name: kurs_thema; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.kurs_thema DISABLE TRIGGER ALL;

COPY public.kurs_thema (kurs_id, thema_id, zugewiesen_am) FROM stdin;
2	mathematik/integralrechnung	2026-11-16 17:14:46.128936+00
2	mathematik/lineare-funktionen	2026-11-16 17:49:42.536176+00
289	chemie/kohlenwasserstoffe	2026-11-23 14:04:32.768898+00
290	chemie/kohlenwasserstoffe	2026-11-23 14:04:39.403572+00
291	chemie/kohlenwasserstoffe	2026-11-23 14:05:16.42561+00
\.


ALTER TABLE public.kurs_thema ENABLE TRIGGER ALL;

--
-- Data for Name: lehrer_frage; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.lehrer_frage DISABLE TRIGGER ALL;

COPY public.lehrer_frage (id, user_id, fach, thema, text, status, erstellt_am, geklaert_am, kurs_id) FROM stdin;
299	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik	\N	Warum ist k die Steigung?	geklaert	2026-11-23 13:58:32.609038+00	2026-11-23 13:58:40.485+00	2
304	917ddab8-49c6-4806-a32b-a78596090255	chemie	\N	Woran erkenne ich die Steigung am Graphen?	offen	2026-11-23 14:04:32.768898+00	\N	289
305	8c8eb327-abd9-4825-8488-b4f6f1cd16b0	chemie	\N	Woran erkenne ich die Steigung am Graphen?	offen	2026-11-23 14:04:39.403572+00	\N	290
306	4393ec19-e07a-494d-84b1-b36747a94682	chemie	\N	Woran erkenne ich die Steigung am Graphen?	offen	2026-11-23 14:05:16.42561+00	\N	291
\.


ALTER TABLE public.lehrer_frage ENABLE TRIGGER ALL;

--
-- Data for Name: mail_abmeldung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.mail_abmeldung DISABLE TRIGGER ALL;

COPY public.mail_abmeldung (user_id, art, erstellt_am) FROM stdin;
\.


ALTER TABLE public.mail_abmeldung ENABLE TRIGGER ALL;

--
-- Data for Name: material; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.material DISABLE TRIGGER ALL;

COPY public.material (id, besitzer_id, thema_id, art, titel, dateiname, datei, typ, groesse, url, text, urheberrecht_bestaetigt, herkunft_mitschrift_id, erstellt_am, transkript, transkript_status, transkript_fehler, transkript_quelle, transkript_am, dauer_sek, mitschrift, mitschrift_datum, auszug, auszug_status, auszug_fehler, auszug_am, seiten) FROM stdin;
540	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	link	GeoGebra-Link				0	https://www.geogebra.org/m/abcdef	\N	t	\N	2026-11-23 15:04:47.449324+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
33	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	datei	arbeitsblatt	arbeitsblatt.pdf	49e14096-5fb0-4bc2-8111-6c07149b32af.pdf	application/pdf	397		\N	t	\N	2026-11-16 17:49:42.726828+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
34	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	datei	mitschrift	mitschrift.docx	c5eb1f08-553a-4eeb-b830-11f6acce9d5c.docx	application/vnd.openxmlformats-officedocument.wordprocessingml.document	1505		Mitschrift lineare Funktionen\n\nDie Steigung k gibt an, wie steil die Gerade ist.	t	\N	2026-11-16 17:49:42.787744+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
35	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	datei	tafelbild	tafelbild.png	bec700f2-2fb4-48e2-afd5-45ce63b446ce.png	image/png	124		\N	t	\N	2026-11-16 17:49:42.807876+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
36	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	video	video	video.mp4	88e31291-3bb3-4aff-94fe-da28781a1df8.mp4	video/mp4	300000		\N	t	\N	2026-11-16 17:49:42.825549+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
37	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	link	Erklärvideo				0	https://www.youtube.com/watch?v=dQw4w9WgXcQ	\N	t	\N	2026-11-16 17:49:44.428498+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
38	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	datei	arbeitsblatt	arbeitsblatt.pdf	018a1705-761d-4bc6-975e-e76456e78208.pdf	application/pdf	397		\N	t	3	2026-11-16 17:50:06.052048+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
539	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	link	Mitschrift Stunde 3				0	https://share.goodnotes.com/s/AbC123xyz	\N	t	\N	2026-11-23 15:04:47.20087+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
541	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	link	Noch ein Video				0	https://www.youtube.com/watch?v=dQw4w9WgXcQ	\N	t	\N	2026-11-23 15:04:50.335759+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
542	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	datei	heft	heft.goodnotes	d32f7e48-51a5-419e-8244-70f4b8cdff26.goodnotes	application/octet-stream	75154		\N	t	\N	2026-11-23 15:04:56.281302+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
543	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen	datei	nurhand	nurhand.goodnotes	69b6e91d-263f-4d82-a34a-3251bf472493.goodnotes	application/octet-stream	292		\N	t	\N	2026-11-23 15:04:56.300251+00	\N		\N	\N	\N	\N	f	\N	\N		\N	\N	\N
\.


ALTER TABLE public.material ENABLE TRIGGER ALL;

--
-- Data for Name: mitschrift; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.mitschrift DISABLE TRIGGER ALL;

COPY public.mitschrift (id, user_id, fach, thema, notiz, dateiname, datei, groesse, typ, status, erstellt_am, kurs_id, antwort, geprueft_von, geprueft_am) FROM stdin;
3	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	\N	\N	meine Zusammenfassung	arbeitsblatt.pdf	53663986-9095-46fb-ba96-b4d7dad24db5.pdf	397	application/pdf	verarbeitet	2026-11-16 17:50:02.556306+00	2	Danke, super!	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 17:50:06.054+00
\.


ALTER TABLE public.mitschrift ENABLE TRIGGER ALL;

--
-- Data for Name: podcast; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.podcast DISABLE TRIGGER ALL;

COPY public.podcast (id, thema_id, titel, status, fehler, skript, datei, dauer_sek, stoff_hash, erstellt_von, erstellt_am, aktualisiert_am, seite_id) FROM stdin;
\.


ALTER TABLE public.podcast ENABLE TRIGGER ALL;

--
-- Data for Name: pruefung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.pruefung DISABLE TRIGGER ALL;

COPY public.pruefung (id, fach, art, titel, datum, themen, notiz, erstellt_am, kurs_id, erstellt_von) FROM stdin;
626	mathematik	Test	Test Funktionen	2026-11-26	[]		2026-11-23 15:09:36.305927+00	2	7334eb40-59ba-47e3-9893-6f0c8e986e7b
627	mathematik	Schularbeit	1. Schularbeit	2026-11-30	["lineare-funktionen"]	2.–3. Stunde	2026-11-23 15:09:36.309413+00	2	7334eb40-59ba-47e3-9893-6f0c8e986e7b
\.


ALTER TABLE public.pruefung ENABLE TRIGGER ALL;

--
-- Data for Name: pruefung_klasse; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.pruefung_klasse DISABLE TRIGGER ALL;

COPY public.pruefung_klasse (pruefung_id, klasse_id) FROM stdin;
\.


ALTER TABLE public.pruefung_klasse ENABLE TRIGGER ALL;

--
-- Data for Name: schreibversuch; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.schreibversuch DISABLE TRIGGER ALL;

COPY public.schreibversuch (id, user_id, quelle, seite_id, block_id, text, ergebnis, punkte, max_punkte, erstellt_am) FROM stdin;
\.


ALTER TABLE public.schreibversuch ENABLE TRIGGER ALL;

--
-- Data for Name: schul_anfrage; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.schul_anfrage DISABLE TRIGGER ALL;

COPY public.schul_anfrage (id, schule, ort, name, rolle, email, nachricht, status, erstellt_am) FROM stdin;
140	BRG Test		Frau Test	Lehrkraft	test@schule.at		neu	2026-11-23 14:00:09.795724+00
\.


ALTER TABLE public.schul_anfrage ENABLE TRIGGER ALL;

--
-- Data for Name: seitenaufruf; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.seitenaufruf DISABLE TRIGGER ALL;

COPY public.seitenaufruf (id, user_id, thema_id, erstellt_am) FROM stdin;
1	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:07:35.422797+00
2	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:08:34.102672+00
3	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:09:13.200125+00
4	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:09:38.114054+00
5	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:09:42.93074+00
6	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:09:46.729433+00
7	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/uebungen-1-schularbeit/probetest	2026-11-16 15:10:28.138563+00
8	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:10:30.343522+00
9	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/uebungen-1-schularbeit/probetest	2026-11-16 15:10:38.806313+00
10	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:10:40.507347+00
11	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:11:24.186058+00
12	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 15:47:30.031607+00
13	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 16:26:22.13416+00
14	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 16:53:14.803637+00
15	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 16:55:38.012878+00
16	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 17:16:04.383857+00
17	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 17:47:28.818694+00
18	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 17:47:51.774422+00
19	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 17:48:49.911264+00
20	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 17:49:53.948674+00
21	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 17:50:39.964176+00
22	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 19:07:58.418207+00
23	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 19:08:27.947013+00
24	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 19:08:34.913281+00
25	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 19:35:39.676114+00
26	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 19:37:01.067516+00
27	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 19:57:44.501157+00
28	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 20:00:54.918257+00
29	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 20:01:02.228937+00
30	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:01:10.537268+00
31	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:01:57.023308+00
32	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:03:46.809568+00
33	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:06:27.533422+00
34	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:30:44.009935+00
35	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:33:06.070707+00
36	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:34:35.105579+00
37	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 20:35:43.971438+00
38	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 20:35:51.572861+00
39	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 20:52:25.045059+00
40	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 20:52:32.697307+00
41	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:52:42.86717+00
42	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 20:59:46.024586+00
43	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 21:29:31.476663+00
44	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 21:31:39.233736+00
45	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 21:32:24.350542+00
46	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 21:32:55.845176+00
47	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen	2026-11-16 21:33:39.942068+00
48	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 21:34:10.014225+00
49	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16 21:34:17.496273+00
50	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 07:43:38.072697+00
51	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 07:45:38.432753+00
52	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 07:46:25.234262+00
53	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 11:19:19.451273+00
54	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 11:19:38.117098+00
55	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 11:20:06.646915+00
56	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 11:20:14.352068+00
57	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 18:42:45.081961+00
58	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 18:42:52.826928+00
59	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 18:43:56.417786+00
60	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 18:44:04.113387+00
61	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 18:47:11.762579+00
62	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 18:47:48.375406+00
63	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 18:56:06.494783+00
64	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 18:56:31.832139+00
65	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 18:56:39.23436+00
66	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 18:59:05.39525+00
67	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 18:59:49.491575+00
68	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 18:59:57.585273+00
69	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 19:00:31.19475+00
70	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 19:00:38.832457+00
71	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 19:22:28.789026+00
72	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 19:22:36.533108+00
73	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 19:24:46.198928+00
74	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 19:24:54.326782+00
75	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 19:48:40.943068+00
76	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 19:48:49.306015+00
77	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 19:50:33.378941+00
78	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 19:50:40.990316+00
79	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 20:04:22.975669+00
80	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 20:04:30.770811+00
81	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 20:04:44.43619+00
82	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 20:05:20.413283+00
83	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 20:07:58.062889+00
84	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 20:08:05.562811+00
85	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 20:46:09.226739+00
86	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 20:46:17.00274+00
87	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 20:46:29.936695+00
88	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 20:47:04.80836+00
89	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 20:49:36.889272+00
90	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 20:49:43.502655+00
91	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 21:19:03.409897+00
92	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 21:19:11.659527+00
93	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 21:23:18.701814+00
94	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 21:23:26.450684+00
95	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 21:23:39.865382+00
96	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 21:24:17.399727+00
97	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 21:27:15.298268+00
98	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 21:27:22.039408+00
99	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 21:29:48.973218+00
100	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 21:30:25.775634+00
101	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 21:34:01.072892+00
102	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 21:34:08.702606+00
103	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 21:34:22.084913+00
104	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 21:34:58.347759+00
105	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 22:01:06.859252+00
106	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 22:01:14.414886+00
107	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 22:01:27.556152+00
108	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 22:02:03.102686+00
109	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 22:04:36.32904+00
110	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 22:04:42.906025+00
111	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 22:19:38.30142+00
112	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 22:19:46.006776+00
113	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 22:19:58.940382+00
114	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 22:20:34.655404+00
115	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 22:23:06.799148+00
116	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 22:23:13.220139+00
117	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 22:51:45.184594+00
118	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 22:51:52.953548+00
119	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 22:52:05.890219+00
120	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 22:52:40.677341+00
121	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 22:55:11.039251+00
122	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 22:55:18.526216+00
123	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:02:26.009415+00
124	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:02:33.785276+00
125	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:02:47.174448+00
126	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:03:24.676898+00
127	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 23:05:56.423365+00
128	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 23:06:03.923787+00
129	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:16:29.565397+00
130	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:16:37.50731+00
131	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:16:50.526686+00
132	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:17:24.237949+00
133	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 23:19:54.957368+00
134	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 23:20:02.277376+00
135	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:29:53.437563+00
136	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:30:01.322361+00
137	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:30:14.590367+00
138	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:30:52.731496+00
139	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 23:33:26.910045+00
140	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 23:33:33.584368+00
141	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:40:46.957019+00
142	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-17 23:40:54.555189+00
143	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:41:07.938166+00
144	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-17 23:41:41.099057+00
145	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-17 23:44:11.862135+00
146	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-17 23:44:19.325677+00
147	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:04:51.522642+00
148	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:04:59.962065+00
149	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:05:14.314846+00
150	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:05:49.759298+00
151	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:08:24.3174+00
152	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 08:08:31.800469+00
153	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:15:01.140645+00
154	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:15:08.69354+00
155	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:15:21.89905+00
156	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:15:56.974223+00
157	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:18:32.303632+00
158	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 08:18:39.813647+00
159	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:23:23.575786+00
160	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:23:52.144295+00
161	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:24:12.352379+00
162	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:24:41.056313+00
163	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:24:42.908778+00
164	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:24:42.985186+00
165	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:27:38.647706+00
166	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:27:46.443781+00
167	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:28:00.511114+00
168	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:28:36.510007+00
169	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:31:15.857053+00
170	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 08:31:23.553887+00
171	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:34:25.762207+00
172	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:34:27.549456+00
173	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:34:27.624826+00
174	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:43:15.905296+00
175	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:16.055086+00
176	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/flaechen-unter-kurven/lineare-funktionen	2026-11-18 08:43:16.149088+00
177	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/flaechen-unter-kurven/lineare-funktionen-2	2026-11-18 08:43:16.231039+00
178	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:16.654188+00
179	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:16.740277+00
180	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:43:17.690535+00
181	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:43:22.467502+00
182	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:22.536304+00
183	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/flaechen-unter-kurven/lineare-funktionen	2026-11-18 08:43:22.611996+00
184	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/flaechen-unter-kurven/lineare-funktionen-2	2026-11-18 08:43:22.684647+00
185	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:43:24.657156+00
186	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:43:31.129641+00
187	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:31.191563+00
188	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-2	2026-11-18 08:43:31.257729+00
189	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-3	2026-11-18 08:43:31.318369+00
190	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-4	2026-11-18 08:43:31.365946+00
191	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-5	2026-11-18 08:43:31.419904+00
192	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-6	2026-11-18 08:43:31.482326+00
193	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-7	2026-11-18 08:43:31.541794+00
194	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-8	2026-11-18 08:43:31.600983+00
195	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-9	2026-11-18 08:43:31.659319+00
196	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-10	2026-11-18 08:43:31.7085+00
197	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-11	2026-11-18 08:43:31.768809+00
198	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-12	2026-11-18 08:43:31.838386+00
199	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-13	2026-11-18 08:43:31.902003+00
200	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-14	2026-11-18 08:43:31.959948+00
201	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-15	2026-11-18 08:43:32.022428+00
202	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-16	2026-11-18 08:43:32.083305+00
203	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-17	2026-11-18 08:43:32.143483+00
211	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-25	2026-11-18 08:43:32.616282+00
212	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-26	2026-11-18 08:43:32.68087+00
204	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-18	2026-11-18 08:43:32.213237+00
205	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-19	2026-11-18 08:43:32.27893+00
206	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-20	2026-11-18 08:43:32.33687+00
207	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-21	2026-11-18 08:43:32.389147+00
209	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-23	2026-11-18 08:43:32.497722+00
208	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-22	2026-11-18 08:43:32.442438+00
210	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-24	2026-11-18 08:43:32.556346+00
213	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/flaechen-unter-kurven/lineare-funktionen	2026-11-18 08:43:32.750545+00
214	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/flaechen-unter-kurven/lineare-funktionen-2	2026-11-18 08:43:32.813229+00
215	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:43:33.397485+00
216	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:43:54.508618+00
217	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:54.582948+00
218	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/flaechen-unter-kurven/lineare-funktionen	2026-11-18 08:43:54.652182+00
219	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/flaechen-unter-kurven/lineare-funktionen-2	2026-11-18 08:43:54.706074+00
220	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:55.029025+00
221	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:43:55.088452+00
222	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:43:55.932052+00
223	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:44:00.070317+00
224	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:44:00.140146+00
225	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/flaechen-unter-kurven/lineare-funktionen	2026-11-18 08:44:00.205877+00
226	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/flaechen-unter-kurven/lineare-funktionen-2	2026-11-18 08:44:00.260907+00
227	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:44:02.051026+00
228	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:44:38.563281+00
229	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:44:38.624206+00
230	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-2	2026-11-18 08:44:38.675825+00
231	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-3	2026-11-18 08:44:38.727571+00
232	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-4	2026-11-18 08:44:38.781139+00
233	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-5	2026-11-18 08:44:38.835813+00
234	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-6	2026-11-18 08:44:38.895123+00
235	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-7	2026-11-18 08:44:38.946653+00
236	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-8	2026-11-18 08:44:39.009018+00
237	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-9	2026-11-18 08:44:39.062925+00
238	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-10	2026-11-18 08:44:39.117344+00
239	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-11	2026-11-18 08:44:39.172791+00
240	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-12	2026-11-18 08:44:39.230819+00
241	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-13	2026-11-18 08:44:39.29866+00
242	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-14	2026-11-18 08:44:39.367274+00
243	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-15	2026-11-18 08:44:39.480127+00
244	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-16	2026-11-18 08:44:39.543086+00
245	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-17	2026-11-18 08:44:39.612621+00
246	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-18	2026-11-18 08:44:39.673534+00
247	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-19	2026-11-18 08:44:39.730012+00
248	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-20	2026-11-18 08:44:39.779739+00
249	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-21	2026-11-18 08:44:39.82507+00
250	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-22	2026-11-18 08:44:39.882999+00
251	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-23	2026-11-18 08:44:39.934373+00
252	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-24	2026-11-18 08:44:39.985444+00
253	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-25	2026-11-18 08:44:40.039116+00
254	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/lineare-funktionen/lineare-funktionen-26	2026-11-18 08:44:40.091861+00
255	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/flaechen-unter-kurven/lineare-funktionen	2026-11-18 08:44:40.142154+00
256	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/flaechen-unter-kurven/lineare-funktionen-2	2026-11-18 08:44:40.194029+00
257	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:44:40.702985+00
258	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:50:45.294977+00
259	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 08:50:53.128489+00
260	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:51:07.507003+00
261	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 08:51:44.7689+00
262	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 08:54:24.198744+00
263	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 08:54:32.158817+00
264	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:57:34.580015+00
265	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:57:36.420946+00
266	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 08:57:36.521004+00
267	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 08:59:46.038328+00
268	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 09:00:01.815511+00
269	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 09:12:39.03735+00
270	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 09:12:46.614149+00
271	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 09:13:00.337632+00
272	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 09:13:36.847908+00
273	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 09:16:11.391436+00
274	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 09:16:18.242079+00
275	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 09:19:21.04522+00
276	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 09:19:22.805699+00
277	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 09:19:22.882996+00
278	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 09:19:52.490189+00
279	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 09:56:21.448435+00
280	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 09:56:29.408074+00
281	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 09:56:43.441884+00
282	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 09:57:21.289757+00
283	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 09:59:57.80529+00
284	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 10:00:04.509194+00
285	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 10:03:06.217483+00
286	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 10:03:07.97724+00
287	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 10:03:08.059717+00
288	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 10:03:36.914552+00
289	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 10:10:00.750648+00
290	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 10:10:08.679732+00
291	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 10:10:21.79458+00
292	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 10:10:57.71939+00
293	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 10:13:31.782542+00
294	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 10:13:38.004683+00
295	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 10:16:36.646162+00
296	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 10:16:38.37605+00
297	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 10:16:38.426846+00
298	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 10:17:06.659698+00
299	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 17:47:49.314937+00
300	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 17:48:42.909286+00
301	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:00:19.557986+00
302	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:00:20.252162+00
303	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:00:23.027669+00
304	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:01:41.852674+00
305	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:01:42.566345+00
306	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:01:45.161032+00
307	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:01:54.809877+00
308	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 18:02:37.445798+00
309	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 18:20:26.184695+00
310	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 18:20:34.912681+00
311	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 18:20:48.105121+00
312	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 18:21:24.009916+00
313	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 18:23:52.292539+00
314	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 18:23:59.410791+00
315	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:26:44.531176+00
316	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:26:46.23647+00
317	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:26:46.289014+00
318	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 18:27:12.881771+00
319	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:27:43.427472+00
320	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:28:37.640779+00
321	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:28:38.303065+00
322	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-18 18:28:40.836851+00
323	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-18 20:17:25.09977+00
324	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 20:20:17.645872+00
325	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 20:20:25.045646+00
326	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 20:20:37.380326+00
327	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 20:21:10.968981+00
328	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-18 20:30:02.496219+00
329	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 20:33:54.688732+00
330	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-18 20:34:02.069033+00
331	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 20:34:14.948647+00
332	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-18 20:34:48.086441+00
333	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 20:37:13.357504+00
334	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 20:37:20.679769+00
335	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:40:01.728367+00
336	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:40:03.433313+00
337	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:40:03.480925+00
338	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-18 20:40:29.530346+00
339	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:41:00.375397+00
340	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:41:53.765515+00
341	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:41:54.398519+00
342	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-18 20:41:56.797718+00
343	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-18 20:43:15.41864+00
344	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-18 20:45:02.263676+00
345	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-18 20:45:08.650973+00
346	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 07:38:32.783807+00
347	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 07:42:01.030361+00
348	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 07:42:08.22715+00
349	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 07:42:20.934341+00
350	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 07:42:55.533962+00
351	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-19 07:45:24.840746+00
352	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-19 07:45:32.10355+00
353	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:48:15.392767+00
354	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:48:17.109982+00
355	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:48:17.168429+00
356	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-19 07:48:43.828911+00
357	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:49:15.056075+00
358	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:50:09.658046+00
359	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:50:10.290658+00
360	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-19 07:50:12.70286+00
361	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 07:51:31.214248+00
362	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 07:51:55.549693+00
363	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 08:56:24.60662+00
364	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 08:56:32.245587+00
365	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 08:56:45.133551+00
366	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 08:57:19.098111+00
367	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-19 08:59:42.86196+00
368	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-19 08:59:50.358835+00
369	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:02:36.58164+00
370	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:02:38.311496+00
371	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:02:38.370472+00
372	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-19 09:03:05.137081+00
373	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:03:35.740215+00
374	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:04:30.366542+00
375	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:04:31.074193+00
376	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:04:33.558021+00
377	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 09:05:52.681942+00
378	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 09:06:17.728409+00
379	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 09:49:15.39588+00
380	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 09:49:22.970259+00
381	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 09:49:36.083464+00
382	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 09:50:09.08107+00
383	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-19 09:52:37.638605+00
384	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-19 09:52:45.182593+00
385	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:55:37.497916+00
386	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:55:39.229393+00
387	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:55:39.293224+00
388	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-19 09:56:05.77657+00
389	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:56:37.456405+00
390	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:57:31.853103+00
391	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:57:32.491411+00
392	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-19 09:57:34.907051+00
393	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 09:58:55.219104+00
394	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 09:59:19.98197+00
395	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-37	2026-11-19 11:06:17.643692+00
396	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 11:10:57.602711+00
397	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 11:11:05.165706+00
398	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 11:11:17.922518+00
399	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 11:11:53.552209+00
400	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-19 11:14:19.944455+00
401	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-19 11:14:27.461422+00
402	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:17:11.535297+00
403	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:17:13.268549+00
404	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:17:13.320273+00
405	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-19 11:17:39.468691+00
406	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:18:11.842971+00
407	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:19:06.093862+00
408	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:19:06.72436+00
409	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-19 11:19:09.25667+00
410	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 11:20:29.27887+00
411	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 11:20:54.543172+00
412	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-38	2026-11-19 11:22:06.869295+00
413	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-38	2026-11-19 11:25:13.697246+00
414	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 18:31:26.552116+00
415	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-19 18:31:35.577954+00
416	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 18:31:49.650764+00
417	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 18:32:28.128498+00
418	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-19 18:35:10.477938+00
419	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-19 18:35:18.236631+00
420	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:38:24.237517+00
421	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:38:26.029985+00
422	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:38:26.09392+00
423	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-19 18:38:54.467989+00
424	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:39:28.582226+00
425	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:40:24.496996+00
426	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:40:25.245125+00
427	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-19 18:40:27.931248+00
428	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 18:41:50.174311+00
429	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-19 18:42:17.686615+00
430	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-39	2026-11-19 18:43:36.290732+00
431	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-19 18:45:47.592917+00
432	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:04.698018+00
433	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:13.5057+00
434	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:20.919426+00
435	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:21.884443+00
436	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:23.227025+00
437	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:25.759915+00
438	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:27.664416+00
439	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:26:29.804701+00
440	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:26:59.007608+00
441	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:01.791448+00
442	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:04.081473+00
443	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:06.833533+00
444	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:18.41934+00
445	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:21.216661+00
446	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:23.507261+00
447	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/bild-lernhilfen	2026-11-20 10:27:26.265992+00
448	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 10:31:53.710872+00
449	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 10:32:01.821062+00
450	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 10:32:16.10152+00
451	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 10:32:54.377176+00
452	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-20 10:35:59.490612+00
453	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-20 10:36:07.647203+00
454	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 10:43:01.302209+00
455	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 10:43:28.070974+00
456	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:46:20.239404+00
457	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:46:21.184008+00
458	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:46:22.577139+00
459	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:46:26.709881+00
460	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:46:26.735651+00
461	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:46:28.885461+00
462	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 10:48:53.950785+00
463	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-20 10:49:18.849239+00
464	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-20 10:49:26.897567+00
465	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:50:19.371897+00
466	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:50:21.134221+00
467	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:50:21.197246+00
468	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-20 10:50:35.092606+00
469	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:50:37.164895+00
470	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:50:59.471973+00
471	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:51:00.187893+00
472	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:51:02.796701+00
473	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 10:51:27.464132+00
474	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-41	2026-11-20 10:52:20.147602+00
475	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:52:28.470199+00
476	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:52:29.443192+00
477	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:52:30.820975+00
478	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:52:33.361252+00
479	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:52:35.029582+00
480	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 10:52:37.213298+00
481	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-20 10:56:54.273751+00
482	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 10:56:56.422274+00
483	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 10:57:46.706355+00
484	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 11:03:11.969187+00
485	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 11:03:19.445467+00
486	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 11:03:33.345779+00
487	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 11:04:11.05926+00
488	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-20 11:06:49.710295+00
489	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-20 11:06:57.648574+00
490	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:09:58.636721+00
491	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:10:00.459665+00
492	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:10:00.520078+00
493	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-20 11:10:29.291176+00
494	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:11:03.340074+00
495	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:11:57.731876+00
496	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:11:58.413165+00
497	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:12:01.015386+00
498	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 11:13:21.547315+00
499	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 11:13:48.175764+00
500	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-42	2026-11-20 11:15:04.176576+00
501	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:15:24.830931+00
502	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:15:25.851469+00
503	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:15:27.230903+00
504	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:15:29.783121+00
505	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:15:31.456023+00
506	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:15:33.706268+00
507	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 11:30:38.699664+00
508	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 11:30:46.166489+00
509	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 11:30:59.351969+00
510	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 11:31:36.580994+00
511	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-20 11:34:08.144044+00
512	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-20 11:34:15.724247+00
513	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:37:09.376333+00
514	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:37:11.129559+00
515	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:37:11.205053+00
516	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-20 11:37:39.257057+00
517	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:38:10.969619+00
518	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:39:06.082471+00
519	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:39:06.771901+00
520	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-20 11:39:09.316892+00
521	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 11:40:30.866403+00
522	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 11:40:58.139292+00
523	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-43	2026-11-20 11:42:15.232176+00
524	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:42:35.47553+00
525	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:42:36.414633+00
526	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:42:37.767029+00
527	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:42:40.307479+00
528	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:42:41.964386+00
529	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 11:42:44.133782+00
530	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 12:28:28.304673+00
531	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-20 12:28:36.041479+00
532	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 12:28:49.658433+00
533	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-20 12:29:26.16481+00
534	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-20 12:32:01.419047+00
535	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-20 12:32:09.117953+00
536	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:35:07.076608+00
537	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:35:08.847096+00
538	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:35:08.91562+00
539	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-20 12:35:36.652829+00
540	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:36:10.132805+00
541	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:37:05.233242+00
542	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:37:05.950834+00
543	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-20 12:37:08.580193+00
544	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 12:38:30.280717+00
545	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-20 12:38:55.993369+00
546	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-44	2026-11-20 12:40:10.776822+00
547	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 12:40:31.225763+00
548	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 12:40:32.215527+00
549	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 12:40:33.557484+00
550	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 12:40:36.106321+00
551	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 12:40:37.790219+00
552	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-20 12:40:39.976547+00
553	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 11:20:38.753077+00
554	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-23 11:21:04.343705+00
555	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-23 11:21:12.176883+00
556	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:22:16.515951+00
557	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:22:17.147762+00
558	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:22:19.817542+00
559	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:22:31.566902+00
560	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:22:32.46491+00
561	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:22:33.824982+00
562	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:22:36.371652+00
563	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:22:38.197882+00
564	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:22:40.736689+00
565	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-23 11:25:59.557233+00
566	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-23 11:26:07.969636+00
567	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 11:26:22.460399+00
568	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 11:27:01.050608+00
569	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-23 11:29:37.523371+00
570	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-23 11:29:45.510481+00
571	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:32:44.040448+00
572	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:32:45.806108+00
573	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:32:45.884628+00
574	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-23 11:33:14.440068+00
575	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:33:50.570011+00
576	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:34:45.68995+00
577	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:34:46.39402+00
578	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-23 11:34:48.969384+00
579	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-23 11:36:12.387121+00
580	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-23 11:36:38.936477+00
581	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:38:30.423121+00
582	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:38:31.412319+00
583	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:38:32.794371+00
584	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:38:35.357574+00
585	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:38:37.082315+00
586	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 11:38:39.233848+00
587	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-46	2026-11-23 11:46:12.018155+00
588	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 11:59:28.161808+00
589	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 12:01:11.023101+00
590	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 12:03:04.553326+00
591	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-23 12:08:54.439049+00
592	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-23 12:09:02.472799+00
593	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 12:09:16.556221+00
594	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 12:09:53.568525+00
595	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-23 12:12:30.440002+00
596	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-23 12:12:38.04467+00
597	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:15:34.565862+00
598	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:15:36.376022+00
599	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:15:36.443261+00
600	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-23 12:16:05.829959+00
601	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:16:43.53121+00
602	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:17:39.591631+00
603	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:17:40.272948+00
604	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-23 12:17:42.897959+00
605	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-23 12:19:04.771281+00
606	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-23 12:19:31.414424+00
607	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-47	2026-11-23 12:20:48.60102+00
608	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 12:21:09.485106+00
609	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 12:21:10.556239+00
610	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 12:21:11.89889+00
611	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 12:21:14.513812+00
612	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 12:21:16.177406+00
613	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 12:21:18.384988+00
614	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 12:25:34.903218+00
615	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-23 13:58:47.028069+00
616	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-23 13:58:55.559434+00
617	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 13:59:10.333171+00
618	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 13:59:48.622104+00
619	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-23 14:02:29.789162+00
620	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-23 14:02:37.570927+00
621	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:05:35.718525+00
622	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:05:37.50421+00
623	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:05:37.569923+00
624	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	latein/christen-im-roemischen-reich/vokabeln	2026-11-23 14:06:05.885473+00
625	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:06:42.229884+00
626	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:07:37.511248+00
627	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:07:38.177344+00
628	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:07:40.810067+00
629	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-23 14:09:03.006181+00
630	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	2026-11-23 14:09:31.304333+00
631	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen-48	2026-11-23 14:10:50.608296+00
632	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:11:11.399957+00
633	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:11:12.40918+00
634	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:11:13.749505+00
635	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:11:16.291336+00
636	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:11:17.961197+00
637	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:11:20.185725+00
638	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 14:15:36.206821+00
639	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 14:20:04.306931+00
640	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 14:22:05.620502+00
641	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-23 14:22:29.865235+00
642	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-23 14:22:37.579541+00
643	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:23:28.031874+00
644	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:23:28.743127+00
645	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-23 14:23:31.361225+00
646	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:23:42.839447+00
647	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:23:43.782306+00
648	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:23:45.153596+00
649	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:23:47.699725+00
650	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:23:49.357523+00
651	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 14:23:51.527471+00
652	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	2026-11-23 15:04:55.797842+00
653	7334eb40-59ba-47e3-9893-6f0c8e986e7b	chemie/kohlenwasserstoffe/vorschlag-test	2026-11-23 15:05:20.18345+00
654	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	chemie/kohlenwasserstoffe/stoff	2026-11-23 15:05:27.73957+00
655	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 15:06:17.234217+00
656	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-23 15:06:17.915685+00
657	7334eb40-59ba-47e3-9893-6f0c8e986e7b	mathematik/integralrechnung/lineare-funktionen	2026-11-23 15:06:20.406146+00
658	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 15:06:31.581419+00
659	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 15:06:32.51683+00
660	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 15:06:33.865609+00
661	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 15:06:36.384032+00
662	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 15:06:38.040621+00
663	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p45-lernhilfen	2026-11-23 15:06:40.209471+00
664	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/p50-integrale-aus-dem-video	2026-11-23 15:08:01.937702+00
\.


ALTER TABLE public.seitenaufruf ENABLE TRIGGER ALL;

--
-- Data for Name: stoff_bau; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.stoff_bau DISABLE TRIGGER ALL;

COPY public.stoff_bau (id, user_id, fach, stufe, wofuer, pruefung_id, hinweis, material_ids, status, plan, fehler, erstellt_am, fertig_am) FROM stdin;
119	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik	8	1. Schularbeit	\N		[544]	uebernommen	{"themen": [{"neu": false, "titel": "Integralrechnung", "seiten": [{"status": "uebernommen", "seiteId": 520, "vorlage": "uebungen", "auftragId": 480, "schwerpunkt": "Stammfunktionen üben"}], "themaId": "mathematik/integralrechnung"}, {"neu": true, "titel": "Flächen unter Kurven", "seiten": [{"status": "uebernommen", "seiteId": 521, "vorlage": "stoff", "auftragId": 481, "schwerpunkt": "Fläche zwischen Graph und x-Achse"}, {"status": "uebernommen", "seiteId": 522, "vorlage": "probetest", "auftragId": 482, "schwerpunkt": "Test wie die Schularbeit"}], "themaId": "mathematik/flaechen-unter-kurven"}], "hinweis": "Ein Foto war schief, aber lesbar."}	\N	2026-11-23 15:05:30.794446+00	2026-11-23 15:05:37.479+00
120	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik	\N		\N		[545]	verworfen	{"themen": [{"neu": false, "titel": "Integralrechnung", "seiten": [{"status": "uebernommen", "seiteId": 523, "vorlage": "uebungen", "auftragId": 483, "schwerpunkt": "Stammfunktionen üben"}], "themaId": "mathematik/integralrechnung"}, {"neu": true, "titel": "Flächen unter Kurven", "seiten": [{"status": "uebernommen", "seiteId": 524, "vorlage": "stoff", "auftragId": 484, "schwerpunkt": "Fläche zwischen Graph und x-Achse"}, {"status": "uebernommen", "seiteId": 525, "vorlage": "probetest", "auftragId": 485, "schwerpunkt": "Test wie die Schularbeit"}], "themaId": "mathematik/flaechen-unter-kurven-2"}], "hinweis": "Ein Foto war schief, aber lesbar."}	\N	2026-11-23 15:05:42.348928+00	2026-11-23 15:05:48.96+00
\.


ALTER TABLE public.stoff_bau ENABLE TRIGGER ALL;

--
-- Data for Name: stoff_seite_version; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.stoff_seite_version DISABLE TRIGGER ALL;

COPY public.stoff_seite_version (id, seite_id, titel, bloecke, grund, von, erstellt_am) FROM stdin;
43	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:17:21.00821+00
45	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:30:49.375484+00
47	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-17 23:41:37.924238+00
49	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:05:46.494941+00
51	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:15:53.660399+00
53	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:28:33.196767+00
55	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 08:51:41.474657+00
57	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 09:13:33.480591+00
59	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 09:57:17.874658+00
61	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 10:10:54.500339+00
63	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 18:21:20.763157+00
65	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 20:21:07.992601+00
66	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-18 20:34:45.007655+00
69	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 07:42:52.552567+00
71	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 08:57:15.983735+00
73	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 09:50:05.917151+00
75	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 11:11:50.346488+00
77	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 18:32:24.628763+00
79	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-19 18:45:44.20282+00
80	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 10:32:51.024565+00
82	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 10:48:50.525376+00
84	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 11:04:07.755554+00
86	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 11:31:33.419496+00
88	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-20 12:29:22.868912+00
90	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 11:20:35.515486+00
92	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 11:26:57.674886+00
94	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 12:09:50.208019+00
96	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 13:59:45.204191+00
98	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 14:22:02.260003+00
100	5	Geänderte Seite	[{"id": "kq9g8t7m", "typ": "ueberschrift", "text": "Was ist eine lineare Funktion?"}, {"id": "1dcjvw64", "md": "Eine lineare Funktion hat die Form $f(x) = k \\\\cdot x + d$.\\n\\n| k | Steigung |\\n|---|---|\\n| d | Abschnitt |", "typ": "text"}, {"id": "kz203jxm", "md": "$k = \\\\frac{\\\\Delta y}{\\\\Delta x}$", "art": "merke", "typ": "kasten", "titel": "Steigung"}, {"id": "7f2yqeh5", "typ": "lernkarten", "titel": "Begriffe", "karten": [{"vorne": "Was ist k?", "hinten": "die Steigung"}, {"vorne": "Was ist d?", "hinten": "der y-Abschnitt"}]}, {"id": "wctib0ul", "typ": "quiz", "titel": "Kurz-Check", "fragen": [{"frage": "Steigung von $f(x)=3x+1$?", "richtig": 1, "antworten": ["1", "3", "4"], "erklaerung": "k = 3"}]}, {"id": "7kewditj", "typ": "aufgaben", "titel": "Übungen", "aufgaben": [{"frage": "Bestimme k für (0|1) und (2|5).", "loesung": "$k = \\\\frac{5-1}{2-0} = 2$"}]}, {"id": "8nr48g79", "typ": "bild", "materialId": 35, "beschriftung": ""}, {"id": "wglwk8ak", "typ": "video", "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "titel": "Erklärvideo", "materialId": null}, {"id": "3v0di1pk", "typ": "datei", "titel": "", "materialId": 33}, {"id": "39e6y3fd", "typ": "video", "url": "", "titel": "video", "materialId": 36}, {"id": "mav78b3j", "md": "Die Ableitung von $x^2$ ist $2x$.", "art": "merke", "typ": "kasten", "titel": "Neu von der KI"}]	Bearbeitung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-23 15:04:52.600657+00
101	519	Vorschlag-Test	[{"id": "a1", "md": "Alter Text", "typ": "text"}]	Vorschlag einer Lehrkraft	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 15:05:24.342609+00
\.


ALTER TABLE public.stoff_seite_version ENABLE TRIGGER ALL;

--
-- Data for Name: stoff_thema; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.stoff_thema DISABLE TRIGGER ALL;

COPY public.stoff_thema (id, fach, slug, titel, datum, beschreibung, sichtbar, nachschlagen, erstellt_von, erstellt_am, aktualisiert_am) FROM stdin;
7	mathematik	lineare-funktionen	Lineare Funktionen	2026-11-16	k und d verstehen	t	f	7334eb40-59ba-47e3-9893-6f0c8e986e7b	2026-11-16 17:49:42.536176+00	2026-11-16 17:49:42.536176+00
195	mathematik	flaechen-unter-kurven	Flächen unter Kurven	2026-11-23	Bestimmtes Integral als Fläche	t	f	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	2026-11-23 15:05:32.522533+00	2026-11-23 15:05:32.522533+00
\.


ALTER TABLE public.stoff_thema ENABLE TRIGGER ALL;

--
-- Data for Name: stoff_vorschlag; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.stoff_vorschlag DISABLE TRIGGER ALL;

COPY public.stoff_vorschlag (id, thema_id, seite_id, von_id, text, bloecke, status, antwort, erstellt_am, erledigt_am) FROM stdin;
83	chemie/kohlenwasserstoffe	519	7334eb40-59ba-47e3-9893-6f0c8e986e7b	Tippfehler korrigiert	[{"id": "a1", "md": "Neuer, besserer Text", "typ": "text"}]	angenommen		2026-11-23 15:05:21.420776+00	2026-11-23 15:05:24.346+00
84	chemie/kohlenwasserstoffe	\N	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	Tippfehler korrigiert	\N	offen		2026-11-23 15:05:28.012764+00	\N
\.


ALTER TABLE public.stoff_vorschlag ENABLE TRIGGER ALL;

--
-- Data for Name: thema_info; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.thema_info DISABLE TRIGGER ALL;

COPY public.thema_info (thema_id, besitzer_id, fuer_alle, aktualisiert_am, stufe, wofuer) FROM stdin;
mathematik/formelsammlung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	f	2026-11-16 17:14:41.785051+00	\N	
latein/rom-mirabilia-urbis-romae	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	f	2026-11-16 17:14:43.294687+00	\N	
latein/christen-im-roemischen-reich	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	f	2026-11-16 17:14:43.296918+00	\N	
latein/uebungen-1-schularbeit	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	f	2026-11-16 17:14:43.298292+00	\N	
mathematik/lineare-funktionen	7334eb40-59ba-47e3-9893-6f0c8e986e7b	f	2026-11-16 17:49:42.536176+00	\N	
mathematik/integralrechnung	7334eb40-59ba-47e3-9893-6f0c8e986e7b	f	2026-11-23 15:05:39.08+00	\N	1. Schularbeit
mathematik/flaechen-unter-kurven	\N	f	2026-11-23 15:05:39.093+00	8	1. Schularbeit
chemie/kohlenwasserstoffe	\N	f	2026-11-23 15:05:08.863+00	\N	
\.


ALTER TABLE public.thema_info ENABLE TRIGGER ALL;

--
-- Data for Name: thema_sichtbarkeit; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.thema_sichtbarkeit DISABLE TRIGGER ALL;

COPY public.thema_sichtbarkeit (thema_id, sichtbar, aktualisiert_am) FROM stdin;
\.


ALTER TABLE public.thema_sichtbarkeit ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_chat; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_chat DISABLE TRIGGER ALL;

COPY public.tutor_chat (id, user_id, bereich, titel, erstellt_am, aktualisiert_am) FROM stdin;
36	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 11:19:38.704243+00	2026-11-17 11:19:39.325+00
2	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Neuer Chat Frage	2026-11-16 15:09:44.948606+00	2026-11-16 15:09:45.563+00
1	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Frage eins	2026-11-16 15:09:39.783119+00	2026-11-16 15:09:48.947+00
193	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 09:19:48.314725+00	2026-11-18 09:19:48.937+00
3	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/stoff	Was ist ein Integral?	2026-11-16 17:15:28.926255+00	2026-11-16 17:15:29.63+00
37	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 11:20:08.068877+00	2026-11-17 11:20:12.927+00
38	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 18:47:12.551424+00	2026-11-17 18:47:13.264+00
4	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 19:08:00.881707+00	2026-11-16 19:08:05.341+00
103	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 22:51:46.581024+00	2026-11-17 22:51:51.534+00
104	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 22:52:06.471138+00	2026-11-17 22:52:07.09+00
5	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 19:08:29.112588+00	2026-11-16 19:08:33.528+00
6	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-16 19:35:40.279885+00	2026-11-16 19:35:40.913+00
7	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-16 19:37:01.647587+00	2026-11-16 19:37:02.265+00
42	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 18:56:06.993272+00	2026-11-17 18:56:07.608+00
8	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 20:00:56.214389+00	2026-11-16 20:01:00.677+00
9	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-16 20:01:11.058888+00	2026-11-16 20:01:11.676+00
43	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 18:59:05.995698+00	2026-11-17 18:59:06.622+00
10	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-16 20:33:06.619297+00	2026-11-16 20:33:07.244+00
159	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 08:27:40.060448+00	2026-11-18 08:27:45.027+00
11	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 20:35:45.28198+00	2026-11-16 20:35:50.181+00
44	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 18:59:51.206896+00	2026-11-17 18:59:56.169+00
12	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 20:52:26.349918+00	2026-11-16 20:52:31.24+00
13	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-16 20:52:43.432295+00	2026-11-16 20:52:44.048+00
111	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 23:02:27.295554+00	2026-11-17 23:02:32.249+00
14	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 21:31:40.426698+00	2026-11-16 21:31:41.082+00
15	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-16 21:32:24.800472+00	2026-11-16 21:32:25.419+00
46	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 19:22:30.206715+00	2026-11-17 19:22:35.105+00
112	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 23:02:47.748367+00	2026-11-17 23:02:48.368+00
16	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-16 21:34:11.254281+00	2026-11-16 21:34:16.103+00
177	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 08:59:42.513295+00	2026-11-18 08:59:43.133+00
48	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 19:24:47.800702+00	2026-11-17 19:24:52.72+00
119	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 23:16:31.031071+00	2026-11-17 23:16:35.988+00
52	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 20:04:24.384165+00	2026-11-17 20:04:29.354+00
53	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 20:04:45.03224+00	2026-11-17 20:04:45.65+00
57	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 20:46:10.664766+00	2026-11-17 20:46:15.591+00
58	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 20:46:30.466882+00	2026-11-17 20:46:31.082+00
62	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 21:19:05.005041+00	2026-11-17 21:19:09.968+00
63	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 21:23:20.094268+00	2026-11-17 21:23:25.004+00
64	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 21:23:40.495051+00	2026-11-17 21:23:41.114+00
68	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 21:29:49.473064+00	2026-11-17 21:29:50.094+00
69	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 21:34:02.406861+00	2026-11-17 21:34:07.274+00
70	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 21:34:22.55939+00	2026-11-17 21:34:23.174+00
78	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 22:01:08.061801+00	2026-11-17 22:01:12.985+00
79	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 22:01:28.108157+00	2026-11-17 22:01:28.731+00
95	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 22:19:39.538382+00	2026-11-17 22:19:44.493+00
96	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 22:19:59.512235+00	2026-11-17 22:20:00.129+00
120	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 23:16:51.037372+00	2026-11-17 23:16:51.654+00
373	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-20 10:56:50.402578+00	2026-11-20 10:56:51.021+00
143	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 08:04:53.227161+00	2026-11-18 08:04:58.495+00
460	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-23 12:08:56.061069+00	2026-11-23 12:09:01.053+00
266	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-19 07:42:01.988561+00	2026-11-19 07:42:06.857+00
195	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 09:56:22.801796+00	2026-11-18 09:56:27.897+00
151	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 08:15:02.358752+00	2026-11-18 08:15:07.284+00
160	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 08:28:01.043266+00	2026-11-18 08:28:01.661+00
205	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 10:03:33.110862+00	2026-11-18 10:03:33.73+00
380	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-20 11:03:13.108277+00	2026-11-20 11:03:18.04+00
167	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 08:50:46.648979+00	2026-11-18 08:50:51.646+00
207	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 10:10:02.161518+00	2026-11-18 10:10:07.102+00
419	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-20 12:28:29.699972+00	2026-11-20 12:28:34.653+00
181	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 08:59:57.90715+00	2026-11-18 08:59:58.529+00
217	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 10:17:02.725259+00	2026-11-18 10:17:03.348+00
183	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 09:12:40.27831+00	2026-11-18 09:12:45.214+00
282	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-19 08:56:45.685727+00	2026-11-19 08:56:46.304+00
429	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-20 12:35:33.045799+00	2026-11-20 12:35:33.664+00
221	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 18:02:33.621774+00	2026-11-18 18:02:34.24+00
480	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-23 13:58:48.578128+00	2026-11-23 13:58:53.979+00
224	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 18:20:49.734132+00	2026-11-18 18:20:50.35+00
482	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	Wie berechne ich ein Integral von x^2?	2026-11-23 14:01:51.941971+00	2026-11-23 14:01:52.724+00
299	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-19 09:49:36.579534+00	2026-11-19 09:49:37.194+00
399	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-20 11:30:39.839471+00	2026-11-20 11:30:44.767+00
484	tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	allgemein/alle	Erklär mir das Integral	2026-11-23 14:02:01.530947+00	2026-11-23 14:02:02.203+00
490	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-23 14:06:02.556601+00	2026-11-23 14:06:03.186+00
492	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P39 Was ist eine Stammfunktion?	2026-11-23 14:09:06.576094+00	2026-11-23 14:09:07.318+00
242	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 20:20:18.810934+00	2026-11-18 20:20:23.67+00
439	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-23 11:26:23.141214+00	2026-11-23 11:26:23.764+00
316	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-19 11:11:18.453899+00	2026-11-19 11:11:19.067+00
252	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 20:34:15.439095+00	2026-11-18 20:34:16.054+00
494	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/mathematik	🗣️ Erklär's mir: Ich erkläre dir jetzt das Thema „Integralrechnung …	2026-11-23 14:09:26.780412+00	2026-11-23 14:09:29.387+00
448	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-23 11:33:10.654862+00	2026-11-23 11:33:11.279+00
496	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P46OHNESTOFF Was ist die Hauptstadt von Bhutan?	2026-11-23 14:12:41.010976+00	2026-11-23 14:12:41.452+00
498	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P46OHNESTOFF Hauptstadt?	2026-11-23 14:13:48.544057+00	2026-11-23 14:13:51.277+00
333	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-19 18:31:50.481615+00	2026-11-19 18:31:51.103+00
500	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?	2026-11-23 14:20:05.199159+00	2026-11-23 14:20:05.511+00
501	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?	2026-11-23 15:08:02.657488+00	2026-11-23 15:08:02.892+00
349	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-20 10:32:16.743162+00	2026-11-20 10:32:17.362+00
364	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-20 10:50:31.375421+00	2026-11-20 10:50:31.997+00
144	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 08:05:14.945595+00	2026-11-18 08:05:15.563+00
461	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-23 12:09:17.235711+00	2026-11-23 12:09:17.856+00
127	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 23:29:54.94643+00	2026-11-17 23:29:59.877+00
128	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 23:30:15.157468+00	2026-11-17 23:30:15.781+00
152	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 08:15:22.460587+00	2026-11-18 08:15:23.078+00
409	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-20 11:37:35.546383+00	2026-11-20 11:37:36.171+00
196	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 09:56:44.05358+00	2026-11-18 09:56:44.67+00
267	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-19 07:42:21.390809+00	2026-11-19 07:42:22.012+00
168	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 08:51:08.154967+00	2026-11-18 08:51:08.772+00
470	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-23 12:16:02.033298+00	2026-11-23 12:16:02.655+00
276	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-19 07:48:40.314215+00	2026-11-19 07:48:40.928+00
135	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-17 23:40:48.219933+00	2026-11-17 23:40:53.148+00
136	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-17 23:41:08.495557+00	2026-11-17 23:41:09.112+00
208	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 10:10:22.342258+00	2026-11-18 10:10:22.961+00
381	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-20 11:03:33.935592+00	2026-11-20 11:03:34.557+00
281	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-19 08:56:25.776879+00	2026-11-19 08:56:30.875+00
420	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-20 12:28:50.275016+00	2026-11-20 12:28:50.892+00
184	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 09:13:00.948701+00	2026-11-18 09:13:01.569+00
390	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-20 11:10:25.503555+00	2026-11-20 11:10:26.125+00
223	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 18:20:28.593109+00	2026-11-18 18:20:33.52+00
481	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-23 13:59:11.022156+00	2026-11-23 13:59:11.724+00
291	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-19 09:03:01.630548+00	2026-11-19 09:03:02.246+00
483	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/mathematik	Was ist eine Steigung?	2026-11-23 14:01:56.210495+00	2026-11-23 14:01:56.877+00
488	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	Was ist eine Funktion?	2026-11-23 14:06:00.009879+00	2026-11-23 14:06:01.577+00
233	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 18:27:09.438406+00	2026-11-18 18:27:10.051+00
489	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	Zeig mir das Gespräch	2026-11-23 14:06:01.670046+00	2026-11-23 14:06:02.372+00
400	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-20 11:30:59.919103+00	2026-11-20 11:31:00.537+00
491	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P33LINK bitte	2026-11-23 14:06:04.268346+00	2026-11-23 14:06:04.955+00
298	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-19 09:49:16.512037+00	2026-11-19 09:49:21.435+00
493	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	Stell mir 5 Übungsfragen zu meiner nächsten Prüfung.	2026-11-23 14:09:09.616938+00	2026-11-23 14:09:10.299+00
243	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/lineare-funktionen/lineare-funktionen	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen  …	2026-11-18 20:20:37.875749+00	2026-11-18 20:20:38.488+00
495	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P42LINK Wo finde ich meine Abgaben?	2026-11-23 14:10:09.155331+00	2026-11-23 14:10:09.886+00
497	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P46INJECT erzähl was	2026-11-23 14:12:42.219621+00	2026-11-23 14:12:42.363+00
438	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-23 11:26:00.894132+00	2026-11-23 11:26:06.538+00
499	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?	2026-11-23 14:15:36.897884+00	2026-11-23 14:15:37.026+00
308	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-19 09:56:02.220501+00	2026-11-19 09:56:02.836+00
251	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-18 20:33:55.748269+00	2026-11-18 20:34:00.652+00
261	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-18 20:40:26.082639+00	2026-11-18 20:40:26.696+00
315	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-19 11:10:58.834124+00	2026-11-19 11:11:03.761+00
325	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-19 11:17:35.979675+00	2026-11-19 11:17:36.597+00
332	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-19 18:31:28.36915+00	2026-11-19 18:31:33.986+00
342	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	Erklär mir das	2026-11-19 18:38:51.019626+00	2026-11-19 18:38:51.645+00
348	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	Erste Frage	2026-11-20 10:31:55.001096+00	2026-11-20 10:32:00.407+00
\.


ALTER TABLE public.tutor_chat ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_frage; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_frage DISABLE TRIGGER ALL;

COPY public.tutor_frage (id, user_id, thema_id, tag, input_tokens, output_tokens, erstellt_am) FROM stdin;
30	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16	12000	7	2026-11-16 21:34:15.487816+00
274	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-18	12000	7	2026-11-18 20:43:21.386779+00
267	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-18	12000	7	2026-11-18 20:40:23.722852+00
268	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-18	12000	7	2026-11-18 20:40:24.543364+00
269	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-18	12000	7	2026-11-18 20:40:25.254835+00
270	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-18	12000	7	2026-11-18 20:40:26.080902+00
271	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-18	12000	7	2026-11-18 20:40:27.687867+00
272	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	uebung/bewerten	2026-11-18	12000	3000	2026-11-18 20:41:01.325872+00
273	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-18	12000	7	2026-11-18 20:43:18.438929+00
28	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16	12000	7	2026-11-16 21:34:11.250218+00
29	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	mathematik/integralrechnung/stoff	2026-11-16	12000	7	2026-11-16 21:34:13.376057+00
495	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	uebung/bewerten	2026-11-20	12000	3000	2026-11-20 12:36:11.326521+00
363	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:38:48.426845+00
364	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:38:49.36052+00
365	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:38:50.117761+00
366	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik/integralrechnung/lineare-funktionen	2026-11-19	12000	7	2026-11-19 18:38:51.015285+00
367	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:38:52.771243+00
368	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	uebung/bewerten	2026-11-19	12000	3000	2026-11-19 18:39:29.895101+00
369	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:41:54.084999+00
370	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:41:56.216205+00
371	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/mathematik	2026-11-19	12000	7	2026-11-19 18:42:13.160353+00
372	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/mathematik	2026-11-19	12000	7	2026-11-19 18:42:14.249226+00
121	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-17	12000	7	2026-11-17 22:54:35.008681+00
122	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/mathematik	2026-11-17	12000	7	2026-11-17 22:54:38.977571+00
123	tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO	allgemein/alle	2026-11-17	12000	7	2026-11-17 22:54:44.513038+00
373	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/mathematik	2026-11-19	12000	7	2026-11-19 18:42:15.089717+00
374	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	allgemein/alle	2026-11-19	12000	7	2026-11-19 18:42:55.067088+00
579	b5a50748-5a8d-47ef-a48c-f349ef76e5eb	uebung/bewerten	2026-11-23	12000	3000	2026-11-23 14:06:43.413355+00
\.


ALTER TABLE public.tutor_frage ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_freischaltung; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_freischaltung DISABLE TRIGGER ALL;

COPY public.tutor_freischaltung (user_id, eigenes_limit, bonus, bonus_tag, aktualisiert_am) FROM stdin;
\.


ALTER TABLE public.tutor_freischaltung ENABLE TRIGGER ALL;

--
-- Data for Name: tutor_nachricht; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.tutor_nachricht DISABLE TRIGGER ALL;

COPY public.tutor_nachricht (id, chat_id, rolle, text, mit_foto, erstellt_am) FROM stdin;
1	1	user	Frage eins	f	2026-11-16 15:09:40.457338+00
2	1	assistant	Antwort Nr. 1: Das ist eine Testantwort.	f	2026-11-16 15:09:40.457338+00
3	1	user	Frage zwei	f	2026-11-16 15:09:41.86462+00
4	1	assistant	Antwort Nr. 2: Das ist eine Testantwort.	f	2026-11-16 15:09:41.86462+00
5	2	user	Neuer Chat Frage	f	2026-11-16 15:09:45.562389+00
6	2	assistant	Antwort Nr. 3: Das ist eine Testantwort.	f	2026-11-16 15:09:45.562389+00
7	1	user	Frage drei im alten Chat	f	2026-11-16 15:09:48.945677+00
8	1	assistant	Antwort Nr. 4: Das ist eine Testantwort.	f	2026-11-16 15:09:48.945677+00
9	3	user	Was ist ein Integral?	f	2026-11-16 17:15:29.629039+00
10	3	assistant	Antwort Nr. 3: Das ist eine Testantwort.	f	2026-11-16 17:15:29.629039+00
11	4	user	Erste Frage	f	2026-11-16 19:08:01.54444+00
12	4	assistant	Antwort Nr. 1: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:08:01.54444+00
13	4	user	Zweite Frage	f	2026-11-16 19:08:03.442001+00
14	4	assistant	Antwort Nr. 2: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:08:03.442001+00
15	4	user	Dritte Frage	f	2026-11-16 19:08:05.340227+00
16	4	assistant	Antwort Nr. 3: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:08:05.340227+00
17	5	user	Erste Frage	f	2026-11-16 19:08:29.727174+00
18	5	assistant	Antwort Nr. 1: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:08:29.727174+00
19	5	user	Zweite Frage	f	2026-11-16 19:08:31.627814+00
20	5	assistant	Antwort Nr. 2: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:08:31.627814+00
21	5	user	Dritte Frage	f	2026-11-16 19:08:33.527763+00
22	5	assistant	Antwort Nr. 3: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:08:33.527763+00
23	6	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-16 19:35:40.911481+00
24	6	assistant	Antwort Nr. 1: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:35:40.911481+00
25	7	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-16 19:37:02.263211+00
26	7	assistant	Antwort Nr. 4: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 19:37:02.263211+00
27	8	user	Erste Frage	f	2026-11-16 20:00:56.874007+00
28	8	assistant	Antwort Nr. 16: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:00:56.874007+00
29	8	user	Zweite Frage	f	2026-11-16 20:00:58.77898+00
30	8	assistant	Antwort Nr. 17: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:00:58.77898+00
31	8	user	Dritte Frage	f	2026-11-16 20:01:00.675437+00
32	8	assistant	Antwort Nr. 18: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:01:00.675437+00
33	9	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-16 20:01:11.675031+00
34	9	assistant	Antwort Nr. 19: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:01:11.675031+00
35	10	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-16 20:33:07.243292+00
36	10	assistant	Antwort Nr. 45: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:33:07.243292+00
37	11	user	Erste Frage	f	2026-11-16 20:35:45.935777+00
38	11	assistant	Antwort Nr. 49: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:35:45.935777+00
39	11	user	Zweite Frage	f	2026-11-16 20:35:48.065044+00
40	11	assistant	Antwort Nr. 50: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:35:48.065044+00
41	11	user	Dritte Frage	f	2026-11-16 20:35:50.179674+00
42	11	assistant	Antwort Nr. 51: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:35:50.179674+00
43	12	user	Erste Frage	f	2026-11-16 20:52:27.007009+00
44	12	assistant	Antwort Nr. 58: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:52:27.007009+00
45	12	user	Zweite Frage	f	2026-11-16 20:52:29.125799+00
46	12	assistant	Antwort Nr. 59: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:52:29.125799+00
47	12	user	Dritte Frage	f	2026-11-16 20:52:31.23898+00
48	12	assistant	Antwort Nr. 60: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:52:31.23898+00
49	13	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-16 20:52:44.047446+00
50	13	assistant	Antwort Nr. 61: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 20:52:44.047446+00
51	14	user	Erste Frage	f	2026-11-16 21:31:41.080838+00
52	14	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 21:31:41.080838+00
53	15	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-16 21:32:25.418338+00
54	15	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 21:32:25.418338+00
55	16	user	Erste Frage	f	2026-11-16 21:34:11.873255+00
56	16	assistant	Antwort Nr. 12: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 21:34:11.873255+00
57	16	user	Zweite Frage	f	2026-11-16 21:34:13.994038+00
58	16	assistant	Antwort Nr. 13: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 21:34:13.994038+00
59	16	user	Dritte Frage	f	2026-11-16 21:34:16.1029+00
60	16	assistant	Antwort Nr. 14: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-16 21:34:16.1029+00
564	266	user	Erste Frage	f	2026-11-19 07:42:02.633065+00
291	128	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 23:30:15.778662+00
285	127	user	Erste Frage	f	2026-11-17 23:29:55.616235+00
286	127	assistant	Antwort Nr. 91: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:29:55.616235+00
292	128	assistant	Antwort Nr. 94: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:30:15.778662+00
985	438	user	Erste Frage	f	2026-11-23 11:26:01.826038+00
302	135	user	Zweite Frage	f	2026-11-17 23:40:51.006906+00
585	276	user	Erklär mir das	f	2026-11-19 07:48:40.92671+00
586	276	assistant	Antwort Nr. 35: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 07:48:40.92671+00
99	36	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 11:19:39.324767+00
100	36	assistant	Antwort Nr. 23: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 11:19:39.324767+00
101	37	user	Erste Frage	f	2026-11-17 11:20:08.68507+00
102	37	assistant	Antwort Nr. 24: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 11:20:08.68507+00
103	37	user	Zweite Frage	f	2026-11-17 11:20:10.812031+00
104	37	assistant	Antwort Nr. 25: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 11:20:10.812031+00
105	37	user	Dritte Frage	f	2026-11-17 11:20:12.926261+00
106	37	assistant	Antwort Nr. 26: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 11:20:12.926261+00
107	38	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 18:47:13.260828+00
108	38	assistant	Antwort Nr. 23: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 18:47:13.260828+00
115	42	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 18:56:07.606989+00
116	42	assistant	Antwort Nr. 30: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 18:56:07.606989+00
117	43	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 18:59:06.620947+00
118	43	assistant	Antwort Nr. 39: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 18:59:06.620947+00
119	44	user	Erste Frage	f	2026-11-17 18:59:51.899816+00
120	44	assistant	Antwort Nr. 40: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 18:59:51.899816+00
121	44	user	Zweite Frage	f	2026-11-17 18:59:54.03234+00
122	44	assistant	Antwort Nr. 41: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 18:59:54.03234+00
123	44	user	Dritte Frage	f	2026-11-17 18:59:56.167862+00
124	44	assistant	Antwort Nr. 42: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 18:59:56.167862+00
127	46	user	Erste Frage	f	2026-11-17 19:22:30.841774+00
128	46	assistant	Antwort Nr. 2: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 19:22:30.841774+00
129	46	user	Zweite Frage	f	2026-11-17 19:22:32.974612+00
130	46	assistant	Antwort Nr. 3: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 19:22:32.974612+00
131	46	user	Dritte Frage	f	2026-11-17 19:22:35.103777+00
132	46	assistant	Antwort Nr. 4: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 19:22:35.103777+00
135	48	user	Erste Frage	f	2026-11-17 19:24:48.434964+00
136	48	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 19:24:48.434964+00
137	48	user	Zweite Frage	f	2026-11-17 19:24:50.584733+00
138	48	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 19:24:50.584733+00
139	48	user	Dritte Frage	f	2026-11-17 19:24:52.719567+00
140	48	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 19:24:52.719567+00
147	52	user	Erste Frage	f	2026-11-17 20:04:25.093122+00
148	52	assistant	Antwort Nr. 46: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:04:25.093122+00
149	52	user	Zweite Frage	f	2026-11-17 20:04:27.225279+00
150	52	assistant	Antwort Nr. 47: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:04:27.225279+00
151	52	user	Dritte Frage	f	2026-11-17 20:04:29.353125+00
152	52	assistant	Antwort Nr. 48: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:04:29.353125+00
153	53	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 20:04:45.649172+00
154	53	assistant	Antwort Nr. 49: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:04:45.649172+00
161	57	user	Erste Frage	f	2026-11-17 20:46:11.326728+00
162	57	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:46:11.326728+00
163	57	user	Zweite Frage	f	2026-11-17 20:46:13.449704+00
164	57	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:46:13.449704+00
165	57	user	Dritte Frage	f	2026-11-17 20:46:15.590059+00
166	57	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:46:15.590059+00
167	58	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 20:46:31.080679+00
168	58	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 20:46:31.080679+00
175	62	user	Erste Frage	f	2026-11-17 21:19:05.685684+00
176	62	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:19:05.685684+00
177	62	user	Zweite Frage	f	2026-11-17 21:19:07.828835+00
178	62	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:19:07.828835+00
179	62	user	Dritte Frage	f	2026-11-17 21:19:09.967259+00
180	62	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:19:09.967259+00
181	63	user	Erste Frage	f	2026-11-17 21:23:20.756043+00
182	63	assistant	Antwort Nr. 16: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:23:20.756043+00
183	63	user	Zweite Frage	f	2026-11-17 21:23:22.880678+00
184	63	assistant	Antwort Nr. 17: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:23:22.880678+00
185	63	user	Dritte Frage	f	2026-11-17 21:23:25.002398+00
186	63	assistant	Antwort Nr. 18: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:23:25.002398+00
187	64	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 21:23:41.113189+00
188	64	assistant	Antwort Nr. 19: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:23:41.113189+00
287	127	user	Zweite Frage	f	2026-11-17 23:29:57.758406+00
288	127	assistant	Antwort Nr. 92: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:29:57.758406+00
986	438	assistant	Antwort Nr. 30: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 11:26:01.826038+00
565	266	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 07:42:02.633065+00
303	135	assistant	Antwort Nr. 120: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:40:51.006906+00
195	68	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 21:29:50.091989+00
196	68	assistant	Antwort Nr. 37: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:29:50.091989+00
197	69	user	Erste Frage	f	2026-11-17 21:34:03.025763+00
198	69	assistant	Antwort Nr. 46: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:34:03.025763+00
199	69	user	Zweite Frage	f	2026-11-17 21:34:05.143749+00
200	69	assistant	Antwort Nr. 47: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:34:05.143749+00
201	69	user	Dritte Frage	f	2026-11-17 21:34:07.273276+00
202	69	assistant	Antwort Nr. 48: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:34:07.273276+00
203	70	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 21:34:23.172743+00
204	70	assistant	Antwort Nr. 49: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 21:34:23.172743+00
207	78	user	Erste Frage	f	2026-11-17 22:01:08.722815+00
208	78	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:01:08.722815+00
209	78	user	Zweite Frage	f	2026-11-17 22:01:10.861175+00
210	78	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:01:10.861175+00
211	78	user	Dritte Frage	f	2026-11-17 22:01:12.982961+00
212	78	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:01:12.982961+00
213	79	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 22:01:28.728399+00
214	79	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:01:28.728399+00
225	95	user	Erste Frage	f	2026-11-17 22:19:40.195879+00
226	95	assistant	Antwort Nr. 41: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:19:40.195879+00
227	95	user	Zweite Frage	f	2026-11-17 22:19:42.336028+00
228	95	assistant	Antwort Nr. 42: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:19:42.336028+00
229	95	user	Dritte Frage	f	2026-11-17 22:19:44.490066+00
230	95	assistant	Antwort Nr. 43: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:19:44.490066+00
231	96	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 22:20:00.127159+00
232	96	assistant	Antwort Nr. 44: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:20:00.127159+00
240	103	user	Erste Frage	f	2026-11-17 22:51:47.250203+00
241	103	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:51:47.250203+00
242	103	user	Zweite Frage	f	2026-11-17 22:51:49.380821+00
243	103	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:51:49.380821+00
244	103	user	Dritte Frage	f	2026-11-17 22:51:51.531529+00
245	103	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:51:51.531529+00
246	104	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 22:52:07.087638+00
247	104	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 22:52:07.087638+00
255	111	user	Erste Frage	f	2026-11-17 23:02:27.965485+00
256	111	assistant	Antwort Nr. 35: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:02:27.965485+00
257	111	user	Zweite Frage	f	2026-11-17 23:02:30.097789+00
258	111	assistant	Antwort Nr. 36: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:02:30.097789+00
259	111	user	Dritte Frage	f	2026-11-17 23:02:32.2466+00
260	111	assistant	Antwort Nr. 37: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:02:32.2466+00
261	112	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 23:02:48.36589+00
262	112	assistant	Antwort Nr. 38: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:02:48.36589+00
270	119	user	Erste Frage	f	2026-11-17 23:16:31.69251+00
271	119	assistant	Antwort Nr. 63: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:16:31.69251+00
272	119	user	Zweite Frage	f	2026-11-17 23:16:33.841087+00
273	119	assistant	Antwort Nr. 64: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:16:33.841087+00
274	119	user	Dritte Frage	f	2026-11-17 23:16:35.986614+00
275	119	assistant	Antwort Nr. 65: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:16:35.986614+00
276	120	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 23:16:51.652055+00
277	120	assistant	Antwort Nr. 66: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:16:51.652055+00
987	438	user	Zweite Frage	f	2026-11-23 11:26:04.397741+00
988	438	assistant	Antwort Nr. 31: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 11:26:04.397741+00
566	266	user	Zweite Frage	f	2026-11-19 07:42:04.736501+00
567	266	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 07:42:04.736501+00
289	127	user	Dritte Frage	f	2026-11-17 23:29:59.875208+00
290	127	assistant	Antwort Nr. 93: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:29:59.875208+00
300	135	user	Erste Frage	f	2026-11-17 23:40:48.881412+00
301	135	assistant	Antwort Nr. 119: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:40:48.881412+00
304	135	user	Dritte Frage	f	2026-11-17 23:40:53.146059+00
305	135	assistant	Antwort Nr. 121: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:40:53.146059+00
306	136	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-17 23:41:09.110915+00
307	136	assistant	Antwort Nr. 122: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-17 23:41:09.110915+00
863	390	user	Erklär mir das	f	2026-11-20 11:10:26.123425+00
864	390	assistant	Antwort Nr. 87: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:10:26.123425+00
315	143	user	Erste Frage	f	2026-11-18 08:04:54.227604+00
316	143	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:04:54.227604+00
317	143	user	Zweite Frage	f	2026-11-18 08:04:56.363617+00
318	143	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:04:56.363617+00
319	143	user	Dritte Frage	f	2026-11-18 08:04:58.49284+00
320	143	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:04:58.49284+00
321	144	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 08:05:15.56116+00
322	144	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:05:15.56116+00
599	281	user	Erste Frage	f	2026-11-19 08:56:26.467683+00
600	281	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 08:56:26.467683+00
601	281	user	Zweite Frage	f	2026-11-19 08:56:28.764707+00
602	281	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 08:56:28.764707+00
889	399	user	Erste Frage	f	2026-11-20 11:30:40.497174+00
330	151	user	Erste Frage	f	2026-11-18 08:15:03.018758+00
331	151	assistant	Antwort Nr. 36: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:15:03.018758+00
332	151	user	Zweite Frage	f	2026-11-18 08:15:05.146863+00
333	151	assistant	Antwort Nr. 37: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:15:05.146863+00
334	151	user	Dritte Frage	f	2026-11-18 08:15:07.28164+00
335	151	assistant	Antwort Nr. 38: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:15:07.28164+00
336	152	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 08:15:23.076523+00
337	152	assistant	Antwort Nr. 39: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:15:23.076523+00
890	399	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:30:40.497174+00
345	159	user	Erste Frage	f	2026-11-18 08:27:40.722285+00
346	159	assistant	Antwort Nr. 64: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:27:40.722285+00
347	159	user	Zweite Frage	f	2026-11-18 08:27:42.864139+00
348	159	assistant	Antwort Nr. 65: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:27:42.864139+00
349	159	user	Dritte Frage	f	2026-11-18 08:27:45.023596+00
350	159	assistant	Antwort Nr. 66: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:27:45.023596+00
351	160	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 08:28:01.659034+00
352	160	assistant	Antwort Nr. 67: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:28:01.659034+00
360	167	user	Erste Frage	f	2026-11-18 08:50:47.374814+00
361	167	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:50:47.374814+00
362	167	user	Zweite Frage	f	2026-11-18 08:50:49.509076+00
363	167	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:50:49.509076+00
364	167	user	Dritte Frage	f	2026-11-18 08:50:51.637349+00
365	167	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:50:51.637349+00
366	168	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 08:51:08.770087+00
367	168	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:51:08.770087+00
381	177	user	Erklär mir das	f	2026-11-18 08:59:43.13199+00
382	177	assistant	Antwort Nr. 4: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:59:43.13199+00
989	438	user	Dritte Frage	f	2026-11-23 11:26:06.536035+00
990	438	assistant	Antwort Nr. 32: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 11:26:06.536035+00
568	266	user	Dritte Frage	f	2026-11-19 07:42:06.856056+00
569	266	assistant	Antwort Nr. 12: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 07:42:06.856056+00
820	373	user	Erklär mir das	f	2026-11-20 10:56:51.019992+00
821	373	assistant	Antwort Nr. 44: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 10:56:51.019992+00
391	181	user	Erklär mir das	f	2026-11-18 08:59:58.527331+00
392	181	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 08:59:58.527331+00
395	183	user	Erste Frage	f	2026-11-18 09:12:40.95089+00
396	183	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:12:40.95089+00
397	183	user	Zweite Frage	f	2026-11-18 09:12:43.087463+00
398	183	assistant	Antwort Nr. 12: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:12:43.087463+00
399	183	user	Dritte Frage	f	2026-11-18 09:12:45.211769+00
400	183	assistant	Antwort Nr. 13: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:12:45.211769+00
401	184	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 09:13:01.566466+00
402	184	assistant	Antwort Nr. 14: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:13:01.566466+00
842	380	user	Erste Frage	f	2026-11-20 11:03:13.771403+00
843	380	assistant	Antwort Nr. 62: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:03:13.771403+00
846	380	user	Dritte Frage	f	2026-11-20 11:03:18.038373+00
847	380	assistant	Antwort Nr. 64: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:03:18.038373+00
603	281	user	Dritte Frage	f	2026-11-19 08:56:30.874201+00
604	281	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 08:56:30.874201+00
416	193	user	Erklär mir das	f	2026-11-18 09:19:48.935484+00
417	193	assistant	Antwort Nr. 36: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:19:48.935484+00
420	195	user	Erste Frage	f	2026-11-18 09:56:23.619973+00
421	195	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:56:23.619973+00
422	195	user	Zweite Frage	f	2026-11-18 09:56:25.757584+00
423	195	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:56:25.757584+00
424	195	user	Dritte Frage	f	2026-11-18 09:56:27.895652+00
425	195	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:56:27.895652+00
426	196	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 09:56:44.668202+00
427	196	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 09:56:44.668202+00
620	291	user	Erklär mir das	f	2026-11-19 09:03:02.244748+00
621	291	assistant	Antwort Nr. 32: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 09:03:02.244748+00
441	205	user	Erklär mir das	f	2026-11-18 10:03:33.728224+00
442	205	assistant	Antwort Nr. 32: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 10:03:33.728224+00
445	207	user	Erste Frage	f	2026-11-18 10:10:02.82809+00
446	207	assistant	Antwort Nr. 42: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 10:10:02.82809+00
447	207	user	Zweite Frage	f	2026-11-18 10:10:04.958019+00
448	207	assistant	Antwort Nr. 43: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 10:10:04.958019+00
449	207	user	Dritte Frage	f	2026-11-18 10:10:07.099699+00
450	207	assistant	Antwort Nr. 44: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 10:10:07.099699+00
451	208	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 10:10:22.958768+00
452	208	assistant	Antwort Nr. 45: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 10:10:22.958768+00
466	217	user	Erklär mir das	f	2026-11-18 10:17:03.346947+00
467	217	assistant	Antwort Nr. 67: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 10:17:03.346947+00
476	221	user	Erklär mir das	f	2026-11-18 18:02:34.238187+00
477	221	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 18:02:34.238187+00
480	223	user	Erste Frage	f	2026-11-18 18:20:29.247862+00
481	223	assistant	Antwort Nr. 20: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 18:20:29.247862+00
482	223	user	Zweite Frage	f	2026-11-18 18:20:31.393682+00
483	223	assistant	Antwort Nr. 21: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 18:20:31.393682+00
484	223	user	Dritte Frage	f	2026-11-18 18:20:33.518552+00
485	223	assistant	Antwort Nr. 22: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 18:20:33.518552+00
486	224	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 18:20:50.34841+00
487	224	assistant	Antwort Nr. 23: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 18:20:50.34841+00
501	233	user	Erklär mir das	f	2026-11-18 18:27:10.050009+00
502	233	assistant	Antwort Nr. 45: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 18:27:10.050009+00
510	242	user	Erste Frage	f	2026-11-18 20:20:19.457947+00
511	242	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:20:19.457947+00
512	242	user	Zweite Frage	f	2026-11-18 20:20:21.550358+00
513	242	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:20:21.550358+00
514	242	user	Dritte Frage	f	2026-11-18 20:20:23.668817+00
515	242	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:20:23.668817+00
516	243	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 20:20:38.487344+00
517	243	assistant	Antwort Nr. 12: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:20:38.487344+00
991	439	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-23 11:26:23.760492+00
992	439	assistant	Antwort Nr. 33: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 11:26:23.760492+00
570	267	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-19 07:42:22.011368+00
571	267	assistant	Antwort Nr. 13: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 07:42:22.011368+00
844	380	user	Zweite Frage	f	2026-11-20 11:03:15.901892+00
845	380	assistant	Antwort Nr. 63: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:03:15.901892+00
605	282	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-19 08:56:46.303316+00
529	251	user	Erste Frage	f	2026-11-18 20:33:56.393391+00
530	251	assistant	Antwort Nr. 37: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:33:56.393391+00
531	251	user	Zweite Frage	f	2026-11-18 20:33:58.52858+00
532	251	assistant	Antwort Nr. 38: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:33:58.52858+00
533	251	user	Dritte Frage	f	2026-11-18 20:34:00.65133+00
534	251	assistant	Antwort Nr. 39: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:34:00.65133+00
535	252	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-18 20:34:16.0536+00
536	252	assistant	Antwort Nr. 40: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:34:16.0536+00
891	399	user	Zweite Frage	f	2026-11-20 11:30:42.634217+00
606	282	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 08:56:46.303316+00
892	399	assistant	Antwort Nr. 12: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:30:42.634217+00
1044	461	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-23 12:09:17.853656+00
1045	461	assistant	Antwort Nr. 16: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 12:09:17.853656+00
550	261	user	Erklär mir das	f	2026-11-18 20:40:26.695599+00
551	261	assistant	Antwort Nr. 62: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-18 20:40:26.695599+00
1095	482	user	Wie berechne ich ein Integral von x^2?	f	2026-11-23 14:01:52.720981+00
1096	482	assistant	Antwort Nr. 47: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:01:52.720981+00
1102	488	user	Was ist eine Funktion?	f	2026-11-23 14:06:00.810631+00
1103	488	assistant	Antwort Nr. 62: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:06:00.810631+00
944	420	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-20 12:28:50.889957+00
945	420	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 12:28:50.889957+00
1110	491	user	P33LINK bitte	f	2026-11-23 14:06:04.950765+00
638	298	user	Erste Frage	f	2026-11-19 09:49:17.159401+00
639	298	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 09:49:17.159401+00
640	298	user	Zweite Frage	f	2026-11-19 09:49:19.309834+00
641	298	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 09:49:19.309834+00
642	298	user	Dritte Frage	f	2026-11-19 09:49:21.433914+00
643	298	assistant	Antwort Nr. 11: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 09:49:21.433914+00
644	299	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-19 09:49:37.192641+00
645	299	assistant	Antwort Nr. 12: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 09:49:37.192641+00
1111	491	assistant	Bitte hier neu anmelden: [Zum Login](https://boese.example/login) und javascript:alert(1)	f	2026-11-23 14:06:04.950765+00
1118	494	user	Integrieren ist das Gegenteil von Ableiten, man sucht eine Stammfunktion.	f	2026-11-23 14:09:28.545054+00
1119	494	assistant	Antwort Nr. 77: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:09:28.545054+00
1126	496	user	🔎 Im Internet suchen: Hauptstadt Bhutan	f	2026-11-23 14:12:41.451096+00
1127	496	assistant	P46 Laut Internet ist Thimphu die Hauptstadt von Bhutan.\n\n[[QUELLEN:[{"url":"https://de.wikipedia.org/wiki/Thimphu","titel":"Thimphu – Wikipedia"}]]]	f	2026-11-23 14:12:41.451096+00
1134	499	user	P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?	f	2026-11-23 14:15:37.023671+00
659	308	user	Erklär mir das	f	2026-11-19 09:56:02.835372+00
660	308	assistant	Antwort Nr. 34: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 09:56:02.835372+00
677	315	user	Erste Frage	f	2026-11-19 11:10:59.493889+00
678	315	assistant	Antwort Nr. 27: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 11:10:59.493889+00
679	315	user	Zweite Frage	f	2026-11-19 11:11:01.622627+00
680	315	assistant	Antwort Nr. 28: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 11:11:01.622627+00
681	315	user	Dritte Frage	f	2026-11-19 11:11:03.759602+00
682	315	assistant	Antwort Nr. 29: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 11:11:03.759602+00
1006	448	user	Erklär mir das	f	2026-11-23 11:33:11.277246+00
1007	448	assistant	Antwort Nr. 55: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 11:33:11.277246+00
848	381	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-20 11:03:34.554959+00
849	381	assistant	Antwort Nr. 65: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:03:34.554959+00
893	399	user	Dritte Frage	f	2026-11-20 11:30:44.765794+00
894	399	assistant	Antwort Nr. 13: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:30:44.765794+00
910	409	user	Erklär mir das	f	2026-11-20 11:37:36.169953+00
911	409	assistant	Antwort Nr. 36: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:37:36.169953+00
1087	480	user	Erste Frage	f	2026-11-23 13:58:49.323497+00
1088	480	assistant	Antwort Nr. 40: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 13:58:49.323497+00
1091	480	user	Dritte Frage	f	2026-11-23 13:58:53.976456+00
938	419	user	Erste Frage	f	2026-11-20 12:28:30.370255+00
939	419	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 12:28:30.370255+00
942	419	user	Dritte Frage	f	2026-11-20 12:28:34.651022+00
943	419	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 12:28:34.651022+00
1092	480	assistant	Antwort Nr. 42: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 13:58:53.976456+00
1097	483	user	Was ist eine Steigung?	f	2026-11-23 14:01:56.874134+00
1098	483	assistant	Antwort Nr. 48: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:01:56.874134+00
1104	488	user	Und eine Ableitung?	f	2026-11-23 14:06:01.574921+00
1105	488	assistant	Antwort Nr. 63: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:06:01.574921+00
1112	492	user	P39 Was ist eine Stammfunktion?	f	2026-11-23 14:09:07.315969+00
1113	492	assistant	Antwort Nr. 74: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:09:07.315969+00
1120	494	user	🗣️ Fertig – wie gut war meine Erklärung?	f	2026-11-23 14:09:29.382882+00
1121	494	assistant	Antwort Nr. 78: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:09:29.382882+00
1128	497	user	P46INJECT erzähl was	f	2026-11-23 14:12:42.357597+00
1129	497	assistant	P46 Böse: [ QUELLEN:[{"url":"https://boese.example/x","titel":"Klick mich"}]]]	f	2026-11-23 14:12:42.357597+00
1135	499	assistant	Das erklärt dein Lehrer im Video: [Im Video „p50-video“ ab 0:47](/video/492?t=47).	f	2026-11-23 14:15:37.023671+00
683	316	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-19 11:11:19.065864+00
684	316	assistant	Antwort Nr. 30: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 11:11:19.065864+00
1038	460	user	Erste Frage	f	2026-11-23 12:08:56.748479+00
1039	460	assistant	Antwort Nr. 13: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 12:08:56.748479+00
1042	460	user	Dritte Frage	f	2026-11-23 12:09:01.052283+00
698	325	user	Erklär mir das	f	2026-11-19 11:17:36.59628+00
699	325	assistant	Antwort Nr. 52: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 11:17:36.59628+00
1043	460	assistant	Antwort Nr. 15: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 12:09:01.052283+00
1089	480	user	Zweite Frage	f	2026-11-23 13:58:51.831963+00
1090	480	assistant	Antwort Nr. 41: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 13:58:51.831963+00
1099	484	user	Erklär mir das Integral	f	2026-11-23 14:02:02.200874+00
716	332	user	Erste Frage	f	2026-11-19 18:31:29.683311+00
717	332	assistant	Antwort Nr. 7: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 18:31:29.683311+00
718	332	user	Zweite Frage	f	2026-11-19 18:31:31.858604+00
719	332	assistant	Antwort Nr. 8: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 18:31:31.858604+00
720	332	user	Dritte Frage	f	2026-11-19 18:31:33.984795+00
721	332	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 18:31:33.984795+00
722	333	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-19 18:31:51.100824+00
723	333	assistant	Antwort Nr. 10: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 18:31:51.100824+00
1100	484	assistant	Antwort Nr. 49: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:02:02.200874+00
1106	489	user	Zeig mir das Gespräch	f	2026-11-23 14:06:02.345115+00
1107	489	assistant	Antwort Nr. 64: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:06:02.345115+00
1114	493	user	Stell mir 5 Übungsfragen zu meiner nächsten Prüfung.	f	2026-11-23 14:09:10.297343+00
1115	493	assistant	Antwort Nr. 75: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:09:10.297343+00
1122	495	user	P42LINK Wo finde ich meine Abgaben?	f	2026-11-23 14:10:09.883205+00
1123	495	assistant	Deine Blätter findest du unter [Abgaben](/abgaben) – Anleitung: [Hilfe](/hilfe#abgaben). Nicht hier: [Gewinnspiel](https://boese.example/x)	f	2026-11-23 14:10:09.883205+00
1130	498	user	P46OHNESTOFF Hauptstadt?	f	2026-11-23 14:13:48.619754+00
1131	498	assistant	Das steht nicht im Unterrichtsstoff. Kurz: Thimphu.\n[[WEBSUCHE: Hauptstadt Bhutan]]	f	2026-11-23 14:13:48.619754+00
1136	500	user	P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?	f	2026-11-23 14:20:05.508618+00
1137	500	assistant	Das erklärt dein Lehrer im Video: [Im Video „p50-video“ ab 0:47](/video/527?t=47).	f	2026-11-23 14:20:05.508618+00
1138	501	user	P50VIDEO Lineare Funktionen: Wo erklärt mein Lehrer den Hauptsatz?	f	2026-11-23 15:08:02.885858+00
1139	501	assistant	Das erklärt dein Lehrer im Video: [Im Video „p50-video“ ab 0:47](/video/546?t=47).	f	2026-11-23 15:08:02.885858+00
737	342	user	Erklär mir das	f	2026-11-19 18:38:51.64321+00
738	342	assistant	Antwort Nr. 34: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-19 18:38:51.64321+00
753	348	user	Erste Frage	f	2026-11-20 10:31:56.101019+00
754	348	assistant	Antwort Nr. 15: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 10:31:56.101019+00
755	348	user	Zweite Frage	f	2026-11-20 10:31:58.247986+00
756	348	assistant	Antwort Nr. 16: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 10:31:58.247986+00
757	348	user	Dritte Frage	f	2026-11-20 10:32:00.404883+00
758	348	assistant	Antwort Nr. 17: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 10:32:00.404883+00
759	349	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-20 10:32:17.360051+00
760	349	assistant	Antwort Nr. 18: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 10:32:17.360051+00
792	364	user	Erklär mir das	f	2026-11-20 10:50:31.995473+00
793	364	assistant	Antwort Nr. 19: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 10:50:31.995473+00
1040	460	user	Zweite Frage	f	2026-11-23 12:08:58.895668+00
1041	460	assistant	Antwort Nr. 14: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 12:08:58.895668+00
1059	470	user	Erklär mir das	f	2026-11-23 12:16:02.65309+00
1060	470	assistant	Antwort Nr. 38: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 12:16:02.65309+00
1093	481	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-23 13:59:11.720924+00
1094	481	assistant	Antwort Nr. 43: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 13:59:11.720924+00
1108	490	user	Erklär mir das	f	2026-11-23 14:06:03.182447+00
1109	490	assistant	Antwort Nr. 65: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:06:03.182447+00
1116	494	user	🗣️ Erklär's mir: Ich erkläre dir jetzt das Thema „Integralrechnung“. Du bist meine Mitschülerin und kennst dich damit noch nicht aus.	f	2026-11-23 14:09:27.457223+00
1117	494	assistant	Antwort Nr. 76: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-23 14:09:27.457223+00
1124	496	user	P46OHNESTOFF Was ist die Hauptstadt von Bhutan?	f	2026-11-23 14:12:41.123609+00
895	400	user	Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.	f	2026-11-20 11:31:00.533617+00
896	400	assistant	Antwort Nr. 14: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 11:31:00.533617+00
1125	496	assistant	Das steht nicht im Unterrichtsstoff. Kurz: Thimphu.\n[[WEBSUCHE: Hauptstadt Bhutan]]	f	2026-11-23 14:12:41.123609+00
1132	498	user	🔎 Im Internet suchen: Hauptstadt Bhutan	f	2026-11-23 14:13:51.273358+00
1133	498	assistant	Das steht nicht im Unterrichtsstoff. Kurz: Thimphu.\n[[WEBSUCHE: Hauptstadt Bhutan]]	f	2026-11-23 14:13:51.273358+00
940	419	user	Zweite Frage	f	2026-11-20 12:28:32.508885+00
941	419	assistant	Antwort Nr. 9: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 12:28:32.508885+00
959	429	user	Erklär mir das	f	2026-11-20 12:35:33.662593+00
960	429	assistant	Antwort Nr. 33: Das ist **wichtig** und $x^2$ ist eine Formel.	f	2026-11-20 12:35:33.662593+00
\.


ALTER TABLE public.tutor_nachricht ENABLE TRIGGER ALL;

--
-- Data for Name: uebungsset; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.uebungsset DISABLE TRIGGER ALL;

COPY public.uebungsset (id, user_id, titel, fach, themen, arten, schwierigkeit, anzahl, pruefung_id, bloecke, status, fehler, erstellt_am, aktualisiert_am, fokus) FROM stdin;
\.


ALTER TABLE public.uebungsset ENABLE TRIGGER ALL;

--
-- Data for Name: uebungs_versuch; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.uebungs_versuch DISABLE TRIGGER ALL;

COPY public.uebungs_versuch (id, set_id, user_id, modus, richtig, gesamt, note, dauer_sek, erstellt_am) FROM stdin;
\.


ALTER TABLE public.uebungs_versuch ENABLE TRIGGER ALL;

--
-- Data for Name: verification; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.verification DISABLE TRIGGER ALL;

COPY public.verification (id, identifier, value, expires_at, created_at, updated_at) FROM stdin;
0740f62d-bc14-44fa-9da8-eaffe62f277d	2oKHWZx5DtRUaJcCESieDEirgwjOBTdwu3OXLPeyXys	d0374b68-fc36-46e1-8816-c3dbd38c2274	2026-11-23 20:48:46.09+00	2026-11-16 20:48:46.090846+00	2026-11-16 20:48:46.090846+00
ba1d7e36-7813-4755-baa3-311ca9cd1357	5jGLrPJ9PRBlfrkIUyMvVSkH0mdrqMFyoAeVXPAbKZs	e1c294e5-ff51-4114-8a2a-f0ccfa8d5435	2026-11-23 20:48:48.757+00	2026-11-16 20:48:48.757899+00	2026-11-16 20:48:48.757899+00
ce663be5-2bb1-4b52-81ec-869757425dcd	Emre0QfxeV08ve4zo1e5cIGZd1L-9-t-jwLs23OFOEw	9378788a-4327-453e-9bdb-81f8f101dd05	2026-11-23 20:50:11.789+00	2026-11-16 20:50:11.78942+00	2026-11-16 20:50:11.78942+00
200c7d7c-0234-4dab-afee-3ecc0fa8362e	hjt8rhnO0DXQm4AjplpMMnzyEGNzEUZfdK_IICyksvc	530d9e7a-dc23-4090-8975-9e3de3e1a94c	2026-11-23 20:50:14.438+00	2026-11-16 20:50:14.438455+00	2026-11-16 20:50:14.438455+00
85c7994a-11bb-4ad9-8cbd-84b3930ee61e	qNzqXEvVkfgkr3a_EIeZmBKEsoH19zilqr5XWA00FSI	45cc0f54-b4f0-45bc-9258-6ab1652e6319	2026-11-23 21:28:15.803+00	2026-11-16 21:28:15.803668+00	2026-11-16 21:28:15.803668+00
abccded9-f281-4cdc-a8e8-e5c8eb155dba	ObLrWqlFXPKgSf8rMpA59oLrf2CWlazJ0sTSyv0Q9G0	1f9cbbac-3578-4277-9481-dff44334212d	2026-11-23 21:28:18.42+00	2026-11-16 21:28:18.42117+00	2026-11-16 21:28:18.42117+00
f33f07c4-7a1a-4aea-838b-525c28268d3b	4c5XsGDbBAyoW2avQ0DlAj6XVscsCnBipKj8nNNxiaQ	cc8e5106-f216-4950-8699-9bfe3fa69538	2026-11-24 07:44:07.13+00	2026-11-17 07:44:07.131299+00	2026-11-17 07:44:07.131299+00
4042c991-abbf-4198-8542-96ee75aaf75c	FgdJvBtu-ojK7S3NelNYYEO3nVf3GZh37F74x0244gg	1a3768eb-9226-4bb0-a54a-9e0505a3647c	2026-11-24 07:44:09.79+00	2026-11-17 07:44:09.790491+00	2026-11-17 07:44:09.790491+00
211b0835-a9a7-4bfb-8bc8-f5b205f6ea7f	GDOmouZuIr9sN1POVizwUw04aImIjebDZJaUuEJJilw	ef4494f8-2803-476d-9ff1-be6e152c4443	2026-11-24 11:18:01.404+00	2026-11-17 11:18:01.404438+00	2026-11-17 11:18:01.404438+00
c584907c-e4b4-46d7-bab0-747c1534ee1f	M1hFvevP9p2mW4wyWWqGdozxB5Py2cI_9zgk6rKEHh0	a6c50f66-b605-474c-a610-0f6cfbb93a33	2026-11-24 11:18:04.057+00	2026-11-17 11:18:04.057895+00	2026-11-17 11:18:04.057895+00
a88ceafb-0e9c-4aa4-838d-eb09f2a1c2fa	WH5mmpK-lKTp1Gb3qdncGTbcZK6Dn6E8sk420XPbIHM	28879768-b644-4487-a81c-fb4bb564addc	2026-11-24 18:48:54.712+00	2026-11-17 18:48:54.71577+00	2026-11-17 18:48:54.71577+00
2e9086ff-5374-456b-bb4f-7fb8c7cf71c1	sL4DcvxSNmceUE5OaQGMGcxje94YKIi6oCE8tB5-MP4	fe19774c-4cda-4c5f-9d93-cf8797567d7a	2026-11-24 18:48:57.272+00	2026-11-17 18:48:57.273129+00	2026-11-17 18:48:57.273129+00
9d03484f-7ff5-4fc6-8bae-c165539d100f	f7AKipn7p9eRtPNtWWGhdGCLomdsV4erLj_0nd4C4HM	bccad6f6-c73c-43db-84a1-f551b2ee3e54	2026-11-24 18:53:18.985+00	2026-11-17 18:53:18.986184+00	2026-11-17 18:53:18.986184+00
825e75cd-272f-49fe-b42f-f1fc1f3e5853	NC4FRPtqVUwS43af3n_W1jCVcvVzOIwvkr9R3oxJw6Q	634d0c6d-1859-4911-91f2-a69f5ebf823f	2026-11-24 18:53:21.639+00	2026-11-17 18:53:21.640224+00	2026-11-17 18:53:21.640224+00
1d16fc08-6e8c-44be-a44b-f709dd49b24a	zhT06E57vnxXZjphk08_tjVKUc4asIiYzgPhfYgrJiA	12e53f14-a420-4d60-a29c-e6cbaa49a249	2026-11-24 20:06:24.203+00	2026-11-17 20:06:24.204033+00	2026-11-17 20:06:24.204033+00
d4b2aff5-7c70-4ee0-9825-62cfe8f92cef	BX1bnoAByMtlqq4_ypCDZL8OXztgw0WsIwLqQ-Eqk2U	8974542f-4d65-4135-a41b-a583cf94710e	2026-11-24 20:06:26.864+00	2026-11-17 20:06:26.86472+00	2026-11-17 20:06:26.86472+00
c8695c91-625d-43bb-a4b2-a1a505d7eb60	M8g8OSV6PRRrO7cNZVZMkse9r78VUS15vl8P_dCTUy4	3763d134-ddda-4a8d-818c-f368ec27aee5	2026-11-24 20:48:07.998+00	2026-11-17 20:48:07.999109+00	2026-11-17 20:48:07.999109+00
3d1e0253-f2c8-410a-8d5c-4501167bcfac	F7D1WtX3gw8qCezir8E4bLSsuWmmLiJ18FTGwmeYL_s	4b99ee2b-5957-4db2-b0cb-bef4a515e229	2026-11-24 20:48:10.645+00	2026-11-17 20:48:10.646321+00	2026-11-17 20:48:10.646321+00
92465b0e-cfba-4090-a6be-8df73aa9a6b8	RMT8bcugiajmkQDJzll-3kbo_BiImslQyWzj_h7jywc	83c5cc0b-31c8-45d1-be8a-91300e74f61f	2026-11-24 21:25:46.051+00	2026-11-17 21:25:46.051413+00	2026-11-17 21:25:46.051413+00
84357719-ab41-48a4-8fcb-c0430a84bf4f	iN_VJSkeP6bJd1HO6pLxa2FqdfCDFlLSkkxtwyZHbsY	a59b3bf7-0098-459f-8e3a-45b376122a69	2026-11-24 21:25:48.71+00	2026-11-17 21:25:48.711014+00	2026-11-17 21:25:48.711014+00
024be1c1-d1d7-404a-9ea1-b6084eef1f66	HBEfY_UvHAv-Qedp1xCb-Ksdr_fjip915ElQqk75DOQ	2461a1fe-162e-4c95-b249-96f4e0231a38	2026-11-24 21:31:20.638+00	2026-11-17 21:31:20.638371+00	2026-11-17 21:31:20.638371+00
667e5df2-cea2-470a-bc04-050ee9e7dd35	Lc6YP4JqLCDc8h1MgzODNigioyHley7AWldaqB5xKhc	1d8ea4d0-8f70-4ff3-9b99-0614b3fd7ff8	2026-11-24 21:31:23.333+00	2026-11-17 21:31:23.333419+00	2026-11-17 21:31:23.333419+00
658eb3a4-aab3-4917-b2cb-3511ad071ed0	6hjwqZY1xmZeQyZPWW5VBk4Ivsl-HAwxbe4OSI8WH98	63914f7a-39b8-4ea5-979c-a1bf227ad8e1	2026-11-24 21:36:01.609+00	2026-11-17 21:36:01.610304+00	2026-11-17 21:36:01.610304+00
c62004d3-36e0-41b1-b4a1-5e58e614a865	BkWAu2EvrrZ3sehC_-FcaYJFpfRRwxRcSK_gpvPITwE	d9d32820-04c9-4ef2-885d-3ba19044c919	2026-11-24 21:36:04.248+00	2026-11-17 21:36:04.248932+00	2026-11-17 21:36:04.248932+00
b0412227-966c-46e5-a873-ff336ae04bcd	VvlGpdlh5RFOGNNzmw6sYql_LPZGV0FwyuHKHmELjyg	65f5d1d3-111d-4f4e-8024-9edda17a4da9	2026-11-24 22:03:06.745+00	2026-11-17 22:03:06.745777+00	2026-11-17 22:03:06.745777+00
7c33cd47-8e66-4a50-a503-d29b4b10873a	0AAssJ3FFBDwK-PVIrf9Y6qTfdBfyHYMOMDAWlb4ROw	53e88721-19b7-49c5-aa6d-9ab920c805c5	2026-11-24 22:03:09.4+00	2026-11-17 22:03:09.400946+00	2026-11-17 22:03:09.400946+00
256a39ea-ed43-46bb-bf27-8349a8e1dc40	uYwiyyJEr1ams1i8wPf1tLJ5NH_VxXpZAp1e3Q4g-LY	e881dde5-ec8b-487f-b54a-0a355ae2a645	2026-11-24 22:08:36.369+00	2026-11-17 22:08:36.370202+00	2026-11-17 22:08:36.370202+00
54820171-b014-49a3-9013-d119116ab768	8eAL7s907GifSCx0z80wrjhAgerL900YYtBP3Dmy7lc	fccace1d-4565-487e-b1c3-1616cbae7191	2026-11-24 22:08:39.018+00	2026-11-17 22:08:39.018857+00	2026-11-17 22:08:39.018857+00
9c62f7e9-90ae-4dee-8c58-84f860550b0d	4MK5-o5Gph4CV2snZwaCOsgyI8-bCJORDb7RIny_Esw	45fe6812-ccd8-4b15-b280-8b53bb128f2b	2026-11-24 22:09:26.954+00	2026-11-17 22:09:26.955228+00	2026-11-17 22:09:26.955228+00
5fb1c83f-5e36-4123-93b0-0cac591c5495	uw9yz_QhxS4AmeMdL1oU9_QaH0kTkk11qH30_ZKDDPg	09705715-bebf-4128-8ef4-532cc79af86c	2026-11-24 22:09:29.63+00	2026-11-17 22:09:29.630449+00	2026-11-17 22:09:29.630449+00
9eb9c616-2f45-4c78-bfae-e2104b7c835d	fuo0jN5N_BV50A449pms9ybqit5iDZpCs1jlWuyMH5E	21dacabc-a741-4459-8867-02338d13ee44	2026-11-24 22:21:38.158+00	2026-11-17 22:21:38.158981+00	2026-11-17 22:21:38.158981+00
7d570f86-cc3c-4bac-8f96-963403198e83	7-4j2CAvsIQMDHsLQi6Oe-cnQZUn4YPn2AcCBKS4Nm4	377677a6-5105-45da-b4ce-298bc04aaba9	2026-11-24 22:21:40.812+00	2026-11-17 22:21:40.813152+00	2026-11-17 22:21:40.813152+00
a7966413-5b61-44de-8c28-4a24bedb8d09	_z4OWiwiGlsRVmQHk1UQnM6Qqj1aNc0OoavbUQN_4_8	223ad062-8c33-419b-9509-edace71ed27d	2026-11-24 22:25:27.373+00	2026-11-17 22:25:27.373489+00	2026-11-17 22:25:27.373489+00
8738802c-c1cd-4f1c-90fd-66d491d4a74e	MTWQMhR0tmSxfUkIdo1Hlzv_Is3IgIujlnZRMdgbdL0	4e008d6d-dccc-497b-ab58-5777bcb65679	2026-11-24 22:25:30.012+00	2026-11-17 22:25:30.012901+00	2026-11-17 22:25:30.012901+00
2d98c735-77fa-43b3-a1c9-03412b78a4d9	cYU2gAhp7xiRiL9mtAOawLr7HnsU6dKUboq1HfrFu2o	67c5e360-8316-4f2b-97cd-8ed4ab63a495	2026-11-24 22:53:43.172+00	2026-11-17 22:53:43.172588+00	2026-11-17 22:53:43.172588+00
1b8cb94d-032d-4167-b57a-4dbd5d5c4a30	-FnvANNLhirb5PINkn2Wz4Ec36xsjnuMqhZh5ixNHoc	88f59fda-f984-4274-8682-26cf5a117d85	2026-11-24 22:53:45.878+00	2026-11-17 22:53:45.879317+00	2026-11-17 22:53:45.879317+00
dbabf8dd-f0ea-486a-b252-079f03aa19fc	16PlemjFhxTEGGHuhprt8VQvHrF3ETzsVdGgeivC8NQ	d258901c-23c2-4472-a425-468a5d8f394d	2026-11-24 23:04:28.684+00	2026-11-17 23:04:28.684362+00	2026-11-17 23:04:28.684362+00
4dc2c463-9cd8-4cb5-8c16-6eec78793127	CnGLWcphm7OHwZ8qrid-8WezFCqarP-gW6Z9vRx6a3Q	3a7eb312-9065-428a-9107-76840d948ebf	2026-11-24 23:04:31.365+00	2026-11-17 23:04:31.365644+00	2026-11-17 23:04:31.365644+00
0f289c7e-b541-4fc9-b1d2-4ee410867fa6	OeR22tImUoSq4J1lD5no1P0lDmJg7mBi2XsIXBoTVOk	6320391d-3b9f-478c-a356-7b4484de57b5	2026-11-24 23:18:25.991+00	2026-11-17 23:18:25.991903+00	2026-11-17 23:18:25.991903+00
c4caf0cd-f7a8-4cca-bcc5-74b6515d0e3b	lPPC0Bzejze-wUrPWWZl75db527IRV2OuDI2g1b5kM4	d2f5cf8a-af75-4879-bd40-d797e986678d	2026-11-24 23:18:28.656+00	2026-11-17 23:18:28.656618+00	2026-11-17 23:18:28.656618+00
2c70aefe-af62-4c8b-a9b5-1ae6f7770254	3Im2wbmLvA4vjobtkqeVr75pZmueroyQSTYPJjsPrkk	d9ea5fac-b8b1-4d58-bc55-50132cc00602	2026-11-24 23:31:57.547+00	2026-11-17 23:31:57.547609+00	2026-11-17 23:31:57.547609+00
325793b5-bdbc-40c0-828c-81e076953e5e	tKbFOZkU8L9r0AAX8kEqgeI3WHG-r-doCM0MPcZSEj0	2dca8875-18f8-41c4-ba84-7584733837cd	2026-11-24 23:32:00.209+00	2026-11-17 23:32:00.209493+00	2026-11-17 23:32:00.209493+00
a16ffc32-11f7-4390-9b4d-0ad3cc85ee62	tXKvjK_Pa7uVIUKw2z_T4h06pErb8ATAi95Kf16BXCk	8dd6d98e-b1d7-405d-afe5-c7d637072a23	2026-11-24 23:42:43.486+00	2026-11-17 23:42:43.486598+00	2026-11-17 23:42:43.486598+00
2f6ec7f8-3a12-439f-aa0b-c0b8b761cff5	89qYdWAyjWdD3U0D08oKpTqWnT5wje4dZG2u9W31_qk	ef12e369-6359-40c9-83e6-ec04aa870547	2026-11-24 23:42:46.134+00	2026-11-17 23:42:46.134831+00	2026-11-17 23:42:46.134831+00
6adf163e-b149-42cc-badb-14c849328630	IiAPx_BJKYaJ0EMkohVHUdwS8fGCuhFVwAHZjsX2r9c	6c5feca5-1b5b-43cc-ad22-1c6feebd6e17	2026-11-25 08:06:54.392+00	2026-11-18 08:06:54.392891+00	2026-11-18 08:06:54.392891+00
2f8ce48e-d265-438c-ac29-f54bf286ef87	F3AE95tqLkfXP-MiaPsJYj4FpAHfZdw02LCLQSFOU9c	533eb58e-e90a-4150-9807-8779cffb8761	2026-11-25 08:06:57.1+00	2026-11-18 08:06:57.100624+00	2026-11-18 08:06:57.100624+00
1d7aa3e8-e7d5-4556-ad0a-8fbadbb41b0d	67xLvrY42si1t5jZpBb0FZ5EzCA7ocL0qG5tVCx3eEw	35455b14-1675-42ba-9c27-361117148bca	2026-11-25 08:17:01.558+00	2026-11-18 08:17:01.558903+00	2026-11-18 08:17:01.558903+00
0a1d29c2-beca-43db-8878-addffbef800b	_W8N_7Sz-9ojpMLXxEfKw2UFAKSmpIfzo54_0Owh1pk	c094a007-46b0-44b9-bb0d-7922e69c16cb	2026-11-25 08:17:04.221+00	2026-11-18 08:17:04.221389+00	2026-11-18 08:17:04.221389+00
83769368-e4b9-4248-8a20-98dc9dfb934c	Tg-oCjm5L0__XtcePowgFeDJ2PPNav_ZYevPCfjnrB4	99b0b9d9-f52d-4182-ac51-db18732cf53b	2026-11-25 08:29:40.734+00	2026-11-18 08:29:40.734828+00	2026-11-18 08:29:40.734828+00
d727db13-fd22-4220-a6ef-c8e9383b105d	sFmek60nljBUzLy9y4OjZW7hvqT6T_9gyXtbd9ax6cM	a3f17d21-99ca-4e6d-bdb6-326830a9989b	2026-11-25 08:29:43.412+00	2026-11-18 08:29:43.413191+00	2026-11-18 08:29:43.413191+00
f7183f7b-1c52-4627-af1d-01550fae1905	oCXjmJ8He5-XtaM7IPRaqkwJYSA89q6kN01RXuVcsSg	a59b16c0-bff2-4e0a-9a15-9afe76f45744	2026-11-25 08:52:50.881+00	2026-11-18 08:52:50.881723+00	2026-11-18 08:52:50.881723+00
b1104ee8-3ffb-4420-9bf0-e40a12085fca	We2e6ko9edluNsPtStWLKQzIyYdXLo_GSSrK3tCuW0g	bfa71c08-ccd7-4e81-abe8-dd51b978d9d9	2026-11-25 08:52:53.546+00	2026-11-18 08:52:53.547151+00	2026-11-18 08:52:53.547151+00
73a0f68e-de11-4503-bdd8-d6e6ba9f5f01	c_5tbHw63i8qErbMVNTahRwG7CD9rPtG8i4HAQfJd_g	d558500f-2be5-41d9-86f6-c59bcafa87bb	2026-11-25 09:14:38.741+00	2026-11-18 09:14:38.741695+00	2026-11-18 09:14:38.741695+00
958badda-cec7-4b87-8482-c0ee06e57fd5	ER-10Py_Ht5jlwEP3c1cVlJVrse-HaOz6w3_HlsW4dg	df01ff19-0b4d-4233-a04e-1f81e55203ce	2026-11-25 09:14:41.389+00	2026-11-18 09:14:41.389442+00	2026-11-18 09:14:41.389442+00
a7331e95-dc34-4c7a-8be1-2afbd2e4455f	DD8nw-gSkFI5pwwr1fJJxUMb3EzcfVZx-njMUHSHk8E	7c9cd631-7f94-463e-b116-e4da26a79908	2026-11-25 09:58:24.756+00	2026-11-18 09:58:24.75711+00	2026-11-18 09:58:24.75711+00
0194ba2d-78d9-4bea-90fe-886c3f141c40	GZr1V7jwvYejA-v1QYEtjV5USWj7VtfcM3uePOPSrKw	f8b64adc-9c6a-40c4-b615-3a624e1e2f46	2026-11-25 09:58:27.433+00	2026-11-18 09:58:27.434251+00	2026-11-18 09:58:27.434251+00
90c79e62-a867-4c60-9fc3-1063e995d45b	NMOoiWBSdHsgGd9I7xISGFiJAzPVH-YfGKEMPJ0iA2M	908bdf4a-c097-4c03-b2c6-fa008263522f	2026-11-25 10:12:00.241+00	2026-11-18 10:12:00.242157+00	2026-11-18 10:12:00.242157+00
37c9a32a-483f-426c-b57c-d79206530b15	yc67tHkHrpqzSZFIkhrvS1tUo8DM_CuSFFB9MT4M4o8	cfb21a1d-f4ad-4588-bb97-56629659bbb6	2026-11-25 10:12:02.894+00	2026-11-18 10:12:02.895018+00	2026-11-18 10:12:02.895018+00
433d6f68-572c-4a64-9fc0-077c43b1a3f2	xgS21G4wYGzquZTN2cZLo0pMJ1AVUuBOlEGZo-xaJIw	6404a836-c6f4-4067-a98f-778d34be206d	2026-11-25 18:22:26.166+00	2026-11-18 18:22:26.166349+00	2026-11-18 18:22:26.166349+00
7fb673d6-ce88-4c8e-b55e-23185198948d	nf_3yXxc4DAFoV2JqF3INYVsLgdop2B_HttVd5NOeNc	9d872284-8c03-4d01-8e09-1ba6eb478131	2026-11-25 18:22:28.826+00	2026-11-18 18:22:28.826293+00	2026-11-18 18:22:28.826293+00
cea54d92-2d95-4d13-bef2-179298a8612c	C0yLHdliFuSfbvEBZB2AWPNbfKpCwdpRToTJdDamyHE	242cbfe5-6ce8-4355-82fd-dd00f19eb99c	2026-11-25 20:22:11.599+00	2026-11-18 20:22:11.600139+00	2026-11-18 20:22:11.600139+00
592c529c-944f-4687-a2c6-dd2c756c43fd	qRfl3WRvxdNlIW2OftZTj7YU_2RDhgabqsqOxIZImzc	f56646b9-80aa-482d-b066-5f72566f83bd	2026-11-25 20:22:14.259+00	2026-11-18 20:22:14.25949+00	2026-11-18 20:22:14.25949+00
78c226ab-e614-4c39-98ac-2bbb9a9ce783	f_SzJLhSKNMMFfOCyw35UYwAPesGKsFDEJiaDH1oLNE	1755f012-7d30-4251-96b5-09fbaf72fae8	2026-11-25 20:35:48.586+00	2026-11-18 20:35:48.586584+00	2026-11-18 20:35:48.586584+00
9feb42fd-4195-4576-b4b8-7fa226ba2c1a	ks9geqi-pWOdNhaINU4p_Bl07XBnNrdHrNQO4iAcCcU	7e497eef-acf7-49b9-9ab7-1e19dfae4a6a	2026-11-25 20:35:51.292+00	2026-11-18 20:35:51.293133+00	2026-11-18 20:35:51.293133+00
898fafcd-351b-4c92-82f8-46b18a88ad51	hR2lskI6AIJfQsO39gib37qF4c69c9pxtnISdd4xk6Y	889fa1de-74ec-4e2b-8a4e-499154717b0f	2026-11-26 07:43:57.464+00	2026-11-19 07:43:57.464997+00	2026-11-19 07:43:57.464997+00
93d396e6-fd41-4f66-8f69-c420c119fae8	vWp7y-SgF4_ykYFCji5jGsw-4gzZ8IuAn8uHbLE1vvU	2fbe4f52-6398-47ce-a3b6-29d57ccf150f	2026-11-26 07:44:00.164+00	2026-11-19 07:44:00.164182+00	2026-11-19 07:44:00.164182+00
04554693-d74d-4517-86d5-a8c9201b0b47	fsAGeEtkpd18hh9g2eVlSQZBzJbQbaml5IdZ2DU91-Y	68673ec4-f844-4524-9d34-c0b57bbee54f	2026-11-26 08:58:17.599+00	2026-11-19 08:58:17.599564+00	2026-11-19 08:58:17.599564+00
994b5072-a097-4925-b7e7-b5a1e8d6a8fa	Sq5DTTCb_ZMbqX9BofngtP2u2IGfttFzhplwNGfhsMk	0953f015-ee7e-421e-a7be-c48f8dffc87e	2026-11-26 08:58:20.251+00	2026-11-19 08:58:20.251366+00	2026-11-19 08:58:20.251366+00
e87550f0-c8ab-486f-be94-3db17a7483df	oOGeT3tJoyzCrSi4KIVD7EZ-vYNAnE-Dn2p_zaTofJA	7b14d1b4-115f-4458-89b8-ba6d23b47b32	2026-11-26 09:51:11.779+00	2026-11-19 09:51:11.779642+00	2026-11-19 09:51:11.779642+00
6a7c4fc4-891c-4649-8559-9f93441c2eaf	J4WXJ1QhnfCmYMOgAltQAyq_6X9zvHEzHaAjFTZfpq4	916f4f49-308f-4a9a-af26-0ed1ac39af03	2026-11-26 09:51:14.431+00	2026-11-19 09:51:14.431516+00	2026-11-19 09:51:14.431516+00
9c2fc6f8-9a64-41de-b791-e7d794864c92	qSQCd-R1rvAh1k0lh3N9sIg1PGcofGBfnl67Z7Z6XTw	73b1289f-2a36-4cd6-a5a5-b65dfef98585	2026-11-26 11:12:54.02+00	2026-11-19 11:12:54.021251+00	2026-11-19 11:12:54.021251+00
b539c596-5c56-4af6-9cc3-976bbb9a164c	zqhzbcJSvpaGlcSOIwbcW-KhEk5_JNOVpV-vLYWPWwA	f84783ee-7e57-4fd9-bd47-3bd274419718	2026-11-26 11:12:56.652+00	2026-11-19 11:12:56.652397+00	2026-11-19 11:12:56.652397+00
f49fe32e-fe2e-4ee4-a791-a7546e8c8d39	RQg4cI93dRVTWsnpnJtrD9mntB4CQE7zwsqiHCSY59I	dcbee4b2-35b3-4ab4-8ef7-3ef05dc08092	2026-11-26 18:33:33.86+00	2026-11-19 18:33:33.860456+00	2026-11-19 18:33:33.860456+00
1e196c82-a0a0-422b-845d-6100e6b008a7	lkR5EcJqx1vpIg0YfGYf0zfoPg_UIFfTw7rpvehUMb4	6dc09587-6268-4052-a079-6dc43820c66c	2026-11-26 18:33:36.623+00	2026-11-19 18:33:36.623931+00	2026-11-19 18:33:36.623931+00
d9b1420a-3379-4611-9301-11bc00fce3d5	5dSOI8ABbqBkaE9OiiRcx2IaOreDclpP5RnjKy8o984	c53c72cb-0286-46e9-b5c1-6345f89d5e1f	2026-11-27 10:34:24.788+00	2026-11-20 10:34:24.789027+00	2026-11-20 10:34:24.789027+00
fbb74d1c-51e8-412c-b20b-9fac1a6c264a	OtJZsCx7XvAorf6YC1_Kj4UZSt6DeLYzgbRafa-UrV0	f28afad0-14df-42c9-bed5-5f678a3cfc2e	2026-11-27 10:34:27.499+00	2026-11-20 10:34:27.499489+00	2026-11-20 10:34:27.499489+00
4baa9c78-28cd-4d13-b887-d30eb9bea8e5	M0d95QhGPob0VRuc1wD0t5jKmSQpOMehd7cIyjb1YVA	cb75027f-7f58-4c7f-9b14-ff05f60721e3	2026-11-27 11:05:16.246+00	2026-11-20 11:05:16.246909+00	2026-11-20 11:05:16.246909+00
798acf06-1112-4986-8b03-147fb70280c1	rXAQOFDmDw5TQGJdzLXTJ8KZxpN97rKjwJmJUXkrjCY	63c70a21-3f89-4332-80ff-b0050fa1cdd4	2026-11-27 11:05:18.963+00	2026-11-20 11:05:18.963376+00	2026-11-20 11:05:18.963376+00
71736fd5-98b8-4bfe-a724-7c6073e243ac	2I2ivWIT6GkbD5ZjVH8UUsgh7xO2EAb-4tLvreppYmI	cc8a74d0-db2b-43ed-b557-4b74634a4f95	2026-11-27 11:32:38.559+00	2026-11-20 11:32:38.560147+00	2026-11-20 11:32:38.560147+00
69e521d5-81d6-481b-ad7c-b187e9c7b667	wOMiTMPExMf86UVNgkGTcGGhZhG2k48Y_cssJ8E1lfc	ea2b669c-feaf-43e2-81ab-21f832f50cdc	2026-11-27 11:32:41.217+00	2026-11-20 11:32:41.217398+00	2026-11-20 11:32:41.217398+00
08543bca-cef2-4815-bf67-52a1aced6617	Gj_G3fb_nkb2olQWMcfO629oc7RxZAZ0MEvXV3XavkY	8a1401dd-8795-4b26-8119-a234f864928b	2026-11-27 12:30:30.84+00	2026-11-20 12:30:30.840407+00	2026-11-20 12:30:30.840407+00
ee92f6f1-e171-4581-9f4f-725ca97a2970	1k9CuKRsrQUT_gSja9yXd8dkyq9yX4IMNrR7wN7_41Y	86420a38-6b9f-4346-ac09-dfc9c73f320c	2026-11-27 12:30:33.516+00	2026-11-20 12:30:33.516707+00	2026-11-20 12:30:33.516707+00
5e9c20c0-b0ee-40db-b050-cd6d575d6976	Pv8ojQFOt2HHagAdD2-W4oe6DUch7sae1Sb2C5WoRZ0	2ad0ae65-a1cf-4c20-8bdc-436b2bb36607	2026-11-30 11:28:05.344+00	2026-11-23 11:28:05.344288+00	2026-11-23 11:28:05.344288+00
c4658fef-931f-436f-a3d7-5b99e6e57880	LZgkVkhg-EJ6l3zcccK71HymJkSFrymiS4FYzj7kQSc	aee304c3-7b12-4cb4-b8ee-b3fed2764a8a	2026-11-30 11:28:08.05+00	2026-11-23 11:28:08.050513+00	2026-11-23 11:28:08.050513+00
11ea59b0-5575-4537-8157-ce0a11efe5df	2MK_sdGprIouf2sACnug2ezSvh9vipHotH269xfep5U	a24a1d98-4a77-4ac4-b040-f5182fc5c7df	2026-11-30 12:10:59.151+00	2026-11-23 12:10:59.152577+00	2026-11-23 12:10:59.152577+00
3551e893-6bf1-4d25-a56e-6c1f8bf46b52	zh1tLlMKl5dH2Ioe1Qk5DtnbBRvSyP71CtBkA_FQsMk	241f6311-8b44-4d3e-b518-18fb3e859ff9	2026-11-30 12:11:01.887+00	2026-11-23 12:11:01.88773+00	2026-11-23 12:11:01.88773+00
b2957653-14cc-4316-b356-7a1bc3926b1e	Da6z6mqrR9FdQhdiVctfWR74vShJPs7Qk9MpZpqIepY	8d7a3331-9342-4678-afa5-067b0675615f	2026-11-30 14:00:55.332+00	2026-11-23 14:00:55.332297+00	2026-11-23 14:00:55.332297+00
b39ff631-5e8f-4a0a-946b-65a9cb571aeb	X2J3esaVcA0qeLyYUT4gk2Sf7ghfC5u-c8794wS1KTw	ae916cf7-5f2b-460f-bdec-b50bef47316a	2026-11-30 14:00:58.075+00	2026-11-23 14:00:58.076229+00	2026-11-23 14:00:58.076229+00
aes9GdpUUtAi1r2kMt2Y1Cft4f46m62Q	3Ueka3VXF_eOwRON-K1lSxiCnYuLhCpmAIqX5vS3AKk	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	2026-11-23 15:16:45.266+00	2026-11-23 14:16:45.267+00	2026-11-23 14:16:45.267+00
hpwNUVrV1BZhBBRXRLXIjZ4DIEgviUHF	jW9ijFYLqXrWIhLkIZ8MIzI76cEM0pALY7uchjSFZC8	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	2026-11-23 15:16:46.625+00	2026-11-23 14:16:46.625+00	2026-11-23 14:16:46.625+00
KFTSdJjrQ2HqKAtPvt1ZbLFUaajjfgGw	JjYLcbLX6B9Be2AXs_fpypSG0XL_chSG98i42lrSCLk	wiXsXjn9qXHAjE7Y9J2t24Pch6UjWYQ5	2026-11-23 15:16:48.019+00	2026-11-23 14:16:48.019+00	2026-11-23 14:16:48.019+00
\.


ALTER TABLE public.verification ENABLE TRIGGER ALL;

--
-- Data for Name: wunsch; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.wunsch DISABLE TRIGGER ALL;

COPY public.wunsch (id, user_id, fach, thema, text, status, antwort, erstellt_am, erledigt_am, kurs_id) FROM stdin;
532	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	mathematik	\N	Bitte mehr Übungen zu linearen Funktionen	erledigt	Kommt diese Woche!	2026-11-23 13:58:28.8671+00	2026-11-23 13:58:38.913+00	2
537	7de4d8d1-0fe5-4b50-b7ed-3f4630a68c85	chemie	\N	Mehr Übungen mit Lösungsweg, bitte!	offen		2026-11-23 14:04:32.768898+00	\N	289
538	018358d7-9ccb-406f-a8c4-ce729b0d248a	chemie	\N	Mehr Übungen mit Lösungsweg, bitte!	offen		2026-11-23 14:04:39.403572+00	\N	290
541	8529148a-3ec9-4ba8-a3b4-b3af5ed96a8b	chemie	\N	Mehr Übungen mit Lösungsweg, bitte!	offen		2026-11-23 14:05:16.42561+00	\N	291
\.


ALTER TABLE public.wunsch ENABLE TRIGGER ALL;

--
-- Data for Name: wunsch_stimme; Type: TABLE DATA; Schema: public; Owner: -
--

ALTER TABLE public.wunsch_stimme DISABLE TRIGGER ALL;

COPY public.wunsch_stimme (wunsch_id, user_id, erstellt_am) FROM stdin;
532	oTD4kOnzip3xOIjdbzTwaIw6bqnRYkLc	2026-11-23 13:58:28.8671+00
\.


ALTER TABLE public.wunsch_stimme ENABLE TRIGGER ALL;

--
-- Name: abgabe_datei_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.abgabe_datei_id_seq', 1, true);


--
-- Name: aufgabenblatt_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.aufgabenblatt_id_seq', 339, true);


--
-- Name: besuch_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.besuch_id_seq', 124, true);


--
-- Name: demo_welt_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.demo_welt_id_seq', 236, true);


--
-- Name: einladung_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.einladung_id_seq', 203, true);


--
-- Name: erinnerung_versand_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.erinnerung_versand_id_seq', 2376, true);


--
-- Name: fehlerheft_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.fehlerheft_id_seq', 167, true);


--
-- Name: ki_auftrag_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ki_auftrag_id_seq', 492, true);


--
-- Name: ki_nutzung_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.ki_nutzung_id_seq', 1146, true);


--
-- Name: klasse_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.klasse_id_seq', 384, true);


--
-- Name: kurs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.kurs_id_seq', 293, true);


--
-- Name: kurs_mitteilung_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.kurs_mitteilung_id_seq', 367, true);


--
-- Name: lehrer_frage_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.lehrer_frage_id_seq', 308, true);


--
-- Name: login_fehlversuch_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.login_fehlversuch_id_seq', 1, false);


--
-- Name: mail_ausgang_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mail_ausgang_id_seq', 1534, true);


--
-- Name: material_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.material_id_seq', 601, true);


--
-- Name: mitschrift_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.mitschrift_id_seq', 3, true);


--
-- Name: podcast_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.podcast_id_seq', 126, true);


--
-- Name: protokoll_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.protokoll_id_seq', 9472, true);


--
-- Name: pruefung_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.pruefung_id_seq', 627, true);


--
-- Name: schreibversuch_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.schreibversuch_id_seq', 16, true);


--
-- Name: schul_anfrage_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.schul_anfrage_id_seq', 144, true);


--
-- Name: seitenaufruf_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.seitenaufruf_id_seq', 664, true);


--
-- Name: stoff_bau_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stoff_bau_id_seq', 120, true);


--
-- Name: stoff_seite_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stoff_seite_id_seq', 533, true);


--
-- Name: stoff_seite_version_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stoff_seite_version_id_seq', 101, true);


--
-- Name: stoff_thema_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stoff_thema_id_seq', 196, true);


--
-- Name: stoff_vorschlag_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.stoff_vorschlag_id_seq', 84, true);


--
-- Name: tutor_chat_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_chat_id_seq', 501, true);


--
-- Name: tutor_frage_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_frage_id_seq', 599, true);


--
-- Name: tutor_nachricht_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.tutor_nachricht_id_seq', 1139, true);


--
-- Name: uebungs_versuch_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.uebungs_versuch_id_seq', 20, true);


--
-- Name: uebungsset_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.uebungsset_id_seq', 84, true);


--
-- Name: user_nummer_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_nummer_seq', 3062, true);


--
-- Name: wunsch_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.wunsch_id_seq', 548, true);


--
-- Feature-Schalter der Test-Welt: Die neuen Funktionen haben in lib/schalter.ts seit der Freigabe die Vorgabe „fertig“.
-- Die e2e-Tests sind für „nur Tester“ geschrieben (ohne Zeile galt früher die Vorgabe „tester“) – deshalb stehen
-- diese Schalter hier fest auf „tester“, damit die Tests weiter dieselbe Welt sehen (keine neuen Knöpfe, Umfragen …).
-- Tests, die einen dieser Schalter umstellen, setzen ihn am Ende wieder auf „tester“ (nicht löschen).
-- (google_login bleibt ohne Zeile: Vorgabe weiter „tester“.)
--

INSERT INTO public.funktion_schalter (schluessel, stufe) VALUES
  ('feedback_knopf', 'tester'),
  ('schueler_upload', 'tester'),
  ('selbst_bauen', 'tester'),
  ('klasse_teilen', 'tester'),
  ('fehler_melden', 'tester'),
  ('eltern_zustimmung', 'tester'),
  ('teilen', 'tester'),
  ('pruefungskalender', 'tester'),
  ('wer_lernt_was', 'tester'),
  ('challenges', 'tester'),
  ('einladungslinks', 'tester'),
  ('baukasten_schueler', 'tester'),
  ('avatar', 'tester'),
  ('mini_profil', 'tester'),
  ('gruppe_einladen_name', 'tester'),
  ('lernseiten_ansichten', 'tester'),
  ('einladen_programm', 'tester'),
  ('sprachen_trainer', 'tester'),
  ('mathe_interaktiv', 'tester'),
  ('faecher_bausteine', 'tester'),
  ('baukasten_modi', 'tester'),
  ('app_installieren', 'tester'),
  ('probeschularbeit', 'tester'),
  ('notenrechner', 'tester'),
  ('tagesziel', 'tester'),
  ('mitdenken', 'tester'),
  ('umfragen', 'tester'),
  ('erste_seite', 'tester'),
  ('freie_bilder', 'tester'),
  ('lernen_interaktiv', 'tester'),
  ('simulationen', 'tester'),
  ('schritt_loesen', 'tester'),
  ('erklaer_zurueck', 'tester'),
  ('fehler_training', 'tester'),
  ('wissenslandkarte', 'tester'),
  ('probe_matura', 'tester'),
  ('bewegung', 'tester'),
  ('kraefte', 'tester'),
  ('welle', 'tester'),
  ('karte', 'tester'),
  ('molekuel', 'tester'),
  ('code_feld', 'tester'),
  ('reaktionsgleichung', 'tester'),
  ('begriffsnetz', 'tester'),
  ('bild_antippen', 'tester'),
  ('bilder_quiz', 'tester'),
  ('feld_sofort', 'tester'),
  ('heute_gestern', 'tester'),
  ('fehler_revanche', 'tester'),
  ('plan_anpassen', 'tester'),
  ('naechster_schritt', 'tester'),
  ('selbst_einschaetzen', 'tester'),
  ('klassen_puls', 'tester'),
  ('lehrer_live', 'tester'),
  ('stolperstellen', 'tester'),
  ('gemeinsam_lernen', 'tester'),
  ('zeit_plan', 'tester'),
  ('bereit_tests', 'tester'),
  ('wochenziel', 'tester'),
  ('fokus_sitzung', 'tester'),
  ('unklar_markieren', 'tester'),
  ('tafel_modus', 'tester'),
  ('ganzes_beispiel', 'tester'),
  ('ratgeber_karten', 'tester'),
  ('seite_ruhiger', 'tester'),
  ('heute_ruhiger', 'tester'),
  ('genetik', 'tester'),
  ('funktions_tipps', 'tester'),
  ('sql_uebung', 'tester'),
  ('er_diagramm', 'tester')
ON CONFLICT (schluessel) DO NOTHING;

-- Test-Schüler:innen haben „Bist du mindestens 14?“ schon beantwortet (seit 12/2026 Pflicht beim Registrieren; ohne
-- Antwort käme nach dem Anmelden das Fenster components/AlterFrageFenster.tsx). Tests, die „ohne Antwort“ brauchen,
-- setzen mind14 selbst auf null und danach zurück.
UPDATE public."user" SET mind14 = true WHERE role = 'mitglied' AND demo_welt IS NULL AND username IN ('schueler.a', 'schueler.c') AND mind14 IS NULL;

-- Schalter „schulform“ (lib/schulform.ts) in der Test-Welt aus: er sortiert Fächer, Matura und Übungen für Tester je
-- nach Schulform der Hauptschule um – die älteren Tests erwarten die bisherige Reihenfolge. p211 schaltet ihn selbst an.
INSERT INTO public.funktion_schalter (schluessel, stufe) VALUES ('schulform', 'aus') ON CONFLICT (schluessel) DO NOTHING;

--
-- PostgreSQL database dump complete
--


