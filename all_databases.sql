--
-- PostgreSQL database cluster dump
--

\restrict bNmKUlgO6BeBMaEevuHd9IkQotlHthT9E88PtZKJeZIa2ouNhNb3VecSqmdFjIg

SET default_transaction_read_only = off;

SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

--
-- Roles
--

CREATE ROLE postgres;
ALTER ROLE postgres WITH SUPERUSER INHERIT CREATEROLE CREATEDB LOGIN REPLICATION BYPASSRLS PASSWORD 'SCRAM-SHA-256$4096:MAxcgMksEviwG7objM04/Q==$1IsjPPGpZ5wFwwPR19p4/6rVubwyfCMC+q0A5U87K+c=:D0inLDwehTmqXzhy7sN/xoxW/xrPFmzH4lR9st04D2M=';

--
-- User Configurations
--








\unrestrict bNmKUlgO6BeBMaEevuHd9IkQotlHthT9E88PtZKJeZIa2ouNhNb3VecSqmdFjIg

--
-- Databases
--

--
-- Database "template1" dump
--

\connect template1

--
-- PostgreSQL database dump
--

\restrict 1WsSQmUcC0ssCYUfk92At4frkDSGlXcEBN9XwRowkx5CAgEHTDbThT063QvEg3c

-- Dumped from database version 18.2
-- Dumped by pg_dump version 18.2

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- PostgreSQL database dump complete
--

\unrestrict 1WsSQmUcC0ssCYUfk92At4frkDSGlXcEBN9XwRowkx5CAgEHTDbThT063QvEg3c

--
-- Database "messmaster" dump
--

--
-- PostgreSQL database dump
--

\restrict 9bMXy0xJwrig7DgRYBAx13v2uk3CCwri57qGlX42TPCXahla5U8aFWx6Oixe9m3

-- Dumped from database version 18.2
-- Dumped by pg_dump version 18.2

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: messmaster; Type: DATABASE; Schema: -; Owner: postgres
--

CREATE DATABASE messmaster WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'English_United States.1252';


ALTER DATABASE messmaster OWNER TO postgres;

\unrestrict 9bMXy0xJwrig7DgRYBAx13v2uk3CCwri57qGlX42TPCXahla5U8aFWx6Oixe9m3
\connect messmaster
\restrict 9bMXy0xJwrig7DgRYBAx13v2uk3CCwri57qGlX42TPCXahla5U8aFWx6Oixe9m3

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    actor_id uuid,
    action character varying(50),
    entity_type character varying(50),
    entity_id uuid,
    old_val jsonb,
    new_val jsonb,
    ip character varying(50),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- Name: central_purchase_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.central_purchase_orders (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    supplier_id uuid,
    status character varying(20) DEFAULT 'pending'::character varying,
    items jsonb DEFAULT '[]'::jsonb,
    total_cost numeric(12,2) DEFAULT 0,
    approved_by uuid,
    expected_at timestamp with time zone
);


ALTER TABLE public.central_purchase_orders OWNER TO postgres;

--
-- Name: central_store; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.central_store (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    ingredient_id uuid,
    current_stock numeric(10,3) DEFAULT 0,
    reorder_threshold numeric(10,3) DEFAULT 0,
    unit_cost numeric(10,2) DEFAULT 0,
    last_updated timestamp with time zone DEFAULT now()
);


ALTER TABLE public.central_store OWNER TO postgres;

--
-- Name: dish_ingredients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dish_ingredients (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    dish_id uuid,
    ingredient_id uuid,
    qty_per_portion numeric(10,3) DEFAULT 0,
    unit character varying(50)
);


ALTER TABLE public.dish_ingredients OWNER TO postgres;

--
-- Name: dishes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dishes (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    name character varying(255) NOT NULL,
    category character varying(100),
    is_veg boolean DEFAULT true,
    prep_time_mins integer DEFAULT 30,
    est_cost_per_portion numeric(10,2) DEFAULT 0,
    notes text,
    image_url text
);


ALTER TABLE public.dishes OWNER TO postgres;

--
-- Name: dispatch_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dispatch_orders (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    to_mess_id uuid,
    items jsonb DEFAULT '[]'::jsonb,
    assigned_to uuid,
    status character varying(20) DEFAULT 'pending'::character varying,
    scheduled_at timestamp with time zone,
    completed_at timestamp with time zone
);


ALTER TABLE public.dispatch_orders OWNER TO postgres;

--
-- Name: dispatch_stops; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dispatch_stops (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    dispatch_order_id uuid,
    mess_id uuid,
    items jsonb DEFAULT '[]'::jsonb,
    stop_order integer DEFAULT 1,
    status character varying(20) DEFAULT 'pending'::character varying,
    confirmed_by uuid,
    confirmed_at timestamp with time zone
);


ALTER TABLE public.dispatch_stops OWNER TO postgres;

--
-- Name: dispatch_variances; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dispatch_variances (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    dispatch_stop_id uuid,
    ingredient_id uuid,
    dispatched_qty numeric(10,3),
    received_qty numeric(10,3),
    reason text
);


ALTER TABLE public.dispatch_variances OWNER TO postgres;

--
-- Name: ingredients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ingredients (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    name character varying(255) NOT NULL,
    unit character varying(50),
    category character varying(50),
    is_central boolean DEFAULT false
);


ALTER TABLE public.ingredients OWNER TO postgres;

--
-- Name: inspection_visits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inspection_visits (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    visited_by uuid,
    visit_date date DEFAULT CURRENT_DATE,
    duration_mins integer,
    notes text,
    follow_up_tasks jsonb DEFAULT '[]'::jsonb
);


ALTER TABLE public.inspection_visits OWNER TO postgres;

--
-- Name: inventory_txns; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inventory_txns (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    source character varying(20),
    location_id uuid,
    ingredient_id uuid,
    type character varying(20),
    qty numeric(10,3),
    reference_id uuid,
    done_by uuid,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.inventory_txns OWNER TO postgres;

--
-- Name: invoices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.invoices (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    subscriber_id uuid,
    mess_id uuid,
    month date,
    total_slots integer DEFAULT 0,
    present_count integer DEFAULT 0,
    absent_count integer DEFAULT 0,
    credits numeric(10,2) DEFAULT 0,
    amount_due numeric(10,2) DEFAULT 0,
    status character varying(20) DEFAULT 'generated'::character varying,
    generated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.invoices OWNER TO postgres;

--
-- Name: local_purchase_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.local_purchase_requests (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    requested_by uuid,
    items jsonb DEFAULT '[]'::jsonb,
    estimated_cost numeric(10,2) DEFAULT 0,
    status character varying(20) DEFAULT 'pending'::character varying,
    approved_by uuid,
    budget_approved numeric(10,2)
);


ALTER TABLE public.local_purchase_requests OWNER TO postgres;

--
-- Name: menu_slots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.menu_slots (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    menu_week_id uuid,
    day_of_week integer,
    meal_type character varying(20),
    dishes jsonb DEFAULT '[]'::jsonb,
    portions integer DEFAULT 50,
    notes text,
    CONSTRAINT menu_slots_day_of_week_check CHECK (((day_of_week >= 1) AND (day_of_week <= 7)))
);


ALTER TABLE public.menu_slots OWNER TO postgres;

--
-- Name: menu_weeks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.menu_weeks (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    week_start_date date NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying,
    published_at timestamp with time zone,
    created_by uuid
);


ALTER TABLE public.menu_weeks OWNER TO postgres;

--
-- Name: mess_inventory; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.mess_inventory (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    ingredient_id uuid,
    current_stock numeric(10,3) DEFAULT 0,
    reorder_threshold numeric(10,3) DEFAULT 5,
    last_updated timestamp with time zone DEFAULT now()
);


ALTER TABLE public.mess_inventory OWNER TO postgres;

--
-- Name: messes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.messes (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    name character varying(255) NOT NULL,
    address text,
    coords jsonb,
    capacity integer DEFAULT 100,
    timezone character varying(50) DEFAULT 'Asia/Kolkata'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.messes OWNER TO postgres;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    type character varying(50),
    title character varying(255),
    body text,
    metadata jsonb DEFAULT '{}'::jsonb,
    read_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: organizations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.organizations (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    owner_id uuid,
    name character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.organizations OWNER TO postgres;

--
-- Name: payments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payments (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    invoice_id uuid,
    amount numeric(10,2) DEFAULT 0,
    method character varying(20),
    reference character varying(255),
    recorded_by uuid,
    paid_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.payments OWNER TO postgres;

--
-- Name: profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.profiles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    name character varying(255) NOT NULL,
    phone character varying(20),
    email character varying(255),
    password_hash character varying(255),
    avatar_url text,
    language_pref character varying(10) DEFAULT 'en'::character varying,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.profiles OWNER TO postgres;

--
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    name character varying(100) NOT NULL,
    permissions jsonb DEFAULT '{}'::jsonb,
    is_system boolean DEFAULT false
);


ALTER TABLE public.roles OWNER TO postgres;

--
-- Name: subscriber_attendance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscriber_attendance (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    subscriber_id uuid,
    date date DEFAULT CURRENT_DATE,
    meal_type character varying(20),
    status character varying(20) DEFAULT 'present'::character varying,
    cutoff_passed boolean DEFAULT false,
    marked_by uuid,
    marked_at timestamp with time zone,
    scan_verified boolean DEFAULT false
);


ALTER TABLE public.subscriber_attendance OWNER TO postgres;

--
-- Name: subscriber_feedback; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscriber_feedback (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    subscriber_id uuid,
    date date DEFAULT CURRENT_DATE,
    meal_type character varying(20),
    rating integer,
    comment text,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT subscriber_feedback_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.subscriber_feedback OWNER TO postgres;

--
-- Name: subscribers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscribers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    profile_id uuid,
    plan_id uuid,
    start_date date DEFAULT CURRENT_DATE,
    end_date date,
    balance_credits numeric(10,2) DEFAULT 0,
    status character varying(20) DEFAULT 'active'::character varying,
    qr_code text
);


ALTER TABLE public.subscribers OWNER TO postgres;

--
-- Name: subscription_plans; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscription_plans (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    name character varying(255) NOT NULL,
    meals_included jsonb DEFAULT '["breakfast", "lunch", "dinner"]'::jsonb,
    price_monthly numeric(10,2) DEFAULT 0,
    price_per_meal numeric(10,2) DEFAULT 0,
    absence_credit boolean DEFAULT false
);


ALTER TABLE public.subscription_plans OWNER TO postgres;

--
-- Name: suppliers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.suppliers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    org_id uuid,
    name character varying(255) NOT NULL,
    phone character varying(20),
    type character varying(20),
    items_supplied text,
    payment_terms text
);


ALTER TABLE public.suppliers OWNER TO postgres;

--
-- Name: task_comments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.task_comments (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    task_id uuid,
    author_id uuid,
    content text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.task_comments OWNER TO postgres;

--
-- Name: task_credits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.task_credits (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    worker_id uuid,
    task_id uuid,
    credits integer DEFAULT 0 NOT NULL,
    task_type character varying(50),
    earned_at timestamp with time zone DEFAULT now(),
    month date DEFAULT date_trunc('month'::text, (CURRENT_DATE)::timestamp with time zone) NOT NULL
);


ALTER TABLE public.task_credits OWNER TO postgres;

--
-- Name: tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tasks (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    type character varying(50),
    title character varying(500) NOT NULL,
    description text,
    assigned_to uuid,
    priority character varying(20) DEFAULT 'normal'::character varying,
    status character varying(20) DEFAULT 'open'::character varying,
    due_at timestamp with time zone,
    completed_at timestamp with time zone,
    linked_menu_slot_id uuid,
    linked_dispatch_id uuid,
    linked_lpr_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.tasks OWNER TO postgres;

--
-- Name: user_mess_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_mess_roles (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    mess_id uuid,
    role_id uuid,
    granted_by uuid,
    granted_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_mess_roles OWNER TO postgres;

--
-- Name: worker_attendance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.worker_attendance (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    worker_id uuid,
    mess_id uuid,
    date date DEFAULT CURRENT_DATE,
    status character varying(20) DEFAULT 'present'::character varying,
    check_in timestamp with time zone,
    check_out timestamp with time zone,
    marked_by uuid
);


ALTER TABLE public.worker_attendance OWNER TO postgres;

--
-- Name: worker_salary_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.worker_salary_records (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    worker_id uuid,
    month date,
    days_present integer DEFAULT 0,
    working_days integer DEFAULT 26,
    payable_salary numeric(10,2) DEFAULT 0,
    paid_at timestamp with time zone,
    paid_by uuid
);


ALTER TABLE public.worker_salary_records OWNER TO postgres;

--
-- Name: workers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    mess_id uuid,
    profile_id uuid,
    role_id uuid,
    shift_start time without time zone,
    shift_end time without time zone,
    salary_monthly numeric(10,2) DEFAULT 0,
    joining_date date DEFAULT CURRENT_DATE,
    status character varying(20) DEFAULT 'active'::character varying
);


ALTER TABLE public.workers OWNER TO postgres;

--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.audit_logs (id, org_id, actor_id, action, entity_type, entity_id, old_val, new_val, ip, created_at) FROM stdin;
\.


--
-- Data for Name: central_purchase_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.central_purchase_orders (id, org_id, supplier_id, status, items, total_cost, approved_by, expected_at) FROM stdin;
\.


--
-- Data for Name: central_store; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.central_store (id, org_id, ingredient_id, current_stock, reorder_threshold, unit_cost, last_updated) FROM stdin;
\.


--
-- Data for Name: dish_ingredients; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.dish_ingredients (id, dish_id, ingredient_id, qty_per_portion, unit) FROM stdin;
e6d394bd-b47b-408d-af41-e327dfe51bd7	e0000000-0000-0000-0000-000000000002	f0000000-0000-0000-0000-000000000001	12.001	kg
b7e4f1c2-cf9f-4580-8d95-d887ac4710a2	e0000000-0000-0000-0000-000000000002	f0000000-0000-0000-0000-000000000003	23.000	kg
cbae06bc-7d26-460d-8d76-73adf234dd86	e0000000-0000-0000-0000-000000000002	f0000000-0000-0000-0000-000000000005	43.000	kg
\.


--
-- Data for Name: dishes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.dishes (id, org_id, name, category, is_veg, prep_time_mins, est_cost_per_portion, notes, image_url) FROM stdin;
e0000000-0000-0000-0000-000000000001	a0000000-0000-0000-0000-000000000001	Dal Tadka	Dal	t	25	18.00	\N	\N
e0000000-0000-0000-0000-000000000004	a0000000-0000-0000-0000-000000000001	Jeera Rice	Rice	t	20	12.00	\N	\N
e0000000-0000-0000-0000-000000000005	a0000000-0000-0000-0000-000000000001	Paneer Butter Masala	Sabzi	t	30	35.00	\N	\N
e0000000-0000-0000-0000-000000000006	a0000000-0000-0000-0000-000000000001	Mixed Veg Raita	Salad	t	10	8.00	\N	\N
bfa3a2e1-6de4-4d1b-823f-7e96f34744fa	a0000000-0000-0000-0000-000000000001	Dahi	Dessert	t	5	10.00		\N
e0000000-0000-0000-0000-000000000002	a0000000-0000-0000-0000-000000000001	Aloo Gobi	Sabzi	t	20	15.00		/uploads/dish-1772229490553-740860675.jpeg
e0000000-0000-0000-0000-000000000003	a0000000-0000-0000-0000-000000000001	Chapati	Bread	t	15	5.00		\N
\.


--
-- Data for Name: dispatch_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.dispatch_orders (id, org_id, to_mess_id, items, assigned_to, status, scheduled_at, completed_at) FROM stdin;
\.


--
-- Data for Name: dispatch_stops; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.dispatch_stops (id, dispatch_order_id, mess_id, items, stop_order, status, confirmed_by, confirmed_at) FROM stdin;
\.


--
-- Data for Name: dispatch_variances; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.dispatch_variances (id, dispatch_stop_id, ingredient_id, dispatched_qty, received_qty, reason) FROM stdin;
\.


--
-- Data for Name: ingredients; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ingredients (id, org_id, name, unit, category, is_central) FROM stdin;
f0000000-0000-0000-0000-000000000001	a0000000-0000-0000-0000-000000000001	Toor Dal	kg	dry	t
f0000000-0000-0000-0000-000000000002	a0000000-0000-0000-0000-000000000001	Rice (Basmati)	kg	dry	t
f0000000-0000-0000-0000-000000000003	a0000000-0000-0000-0000-000000000001	Wheat Flour (Atta)	kg	dry	t
f0000000-0000-0000-0000-000000000004	a0000000-0000-0000-0000-000000000001	Onion	kg	fresh	f
f0000000-0000-0000-0000-000000000005	a0000000-0000-0000-0000-000000000001	Potato	kg	fresh	f
f0000000-0000-0000-0000-000000000006	a0000000-0000-0000-0000-000000000001	Cooking Oil	litre	dry	t
f0000000-0000-0000-0000-000000000007	a0000000-0000-0000-0000-000000000001	Paneer	kg	dairy	f
f0000000-0000-0000-0000-000000000008	a0000000-0000-0000-0000-000000000001	Curd	kg	dairy	f
\.


--
-- Data for Name: inspection_visits; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.inspection_visits (id, mess_id, visited_by, visit_date, duration_mins, notes, follow_up_tasks) FROM stdin;
\.


--
-- Data for Name: inventory_txns; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.inventory_txns (id, source, location_id, ingredient_id, type, qty, reference_id, done_by, created_at) FROM stdin;
afb01070-f25c-4dce-9fb4-ed8c0f1fce26	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000008	in	10.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:06:09.685638+05:30
48b43b06-2336-48ac-a58e-2f04ba403a52	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000007	in	15.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:06:14.07034+05:30
96fb56ed-5e0b-412b-a528-c113883b4d0e	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000006	in	15.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:06:18.529134+05:30
8558139c-53c5-4d1e-a3cb-361bac0534f6	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000002	in	19.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:06:23.735254+05:30
aece0479-eeed-47c2-b6fa-586b2b1a590a	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000001	in	23.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:22:06.902764+05:30
36979844-10e1-4019-85da-2a6719c56467	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000003	in	10.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:22:22.32581+05:30
c0d6a427-65a8-406d-a40e-9f587ce17120	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000001	out	10.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:26:13.62692+05:30
3f1c0473-10be-40e1-88db-e70f1dde09ea	mess	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000005	in	100.000	\N	b0000000-0000-0000-0000-000000000001	2026-02-28 04:26:30.344567+05:30
\.


--
-- Data for Name: invoices; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.invoices (id, subscriber_id, mess_id, month, total_slots, present_count, absent_count, credits, amount_due, status, generated_at) FROM stdin;
f0b989b5-a7db-415a-8af8-383340b8df63	eb243b90-bb45-4610-b08f-bc9b721a8be6	d0000000-0000-0000-0000-000000000001	2026-02-01	0	0	0	0.00	2000.00	generated	2026-02-28 04:09:07.129038+05:30
\.


--
-- Data for Name: local_purchase_requests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.local_purchase_requests (id, mess_id, requested_by, items, estimated_cost, status, approved_by, budget_approved) FROM stdin;
\.


--
-- Data for Name: menu_slots; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.menu_slots (id, menu_week_id, day_of_week, meal_type, dishes, portions, notes) FROM stdin;
8293b34c-c75c-4dd2-8f1b-0988f7266a71	26372e2e-2fb8-41ed-a15e-4557dbc27118	1	breakfast	[{"id": "e0000000-0000-0000-0000-000000000002", "name": "Aloo Gobi"}, {"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}, {"id": "bfa3a2e1-6de4-4d1b-823f-7e96f34744fa", "name": "Dahi"}, {"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
6feba438-d4c0-4ef3-95ee-3c0e833ce37f	26372e2e-2fb8-41ed-a15e-4557dbc27118	5	dinner	[{"id": "e0000000-0000-0000-0000-000000000002", "name": "Aloo Gobi"}, {"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}]	50	
04f169da-c87e-4dc5-b72b-98351d89695f	26372e2e-2fb8-41ed-a15e-4557dbc27118	5	snacks	[{"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}, {"id": "bfa3a2e1-6de4-4d1b-823f-7e96f34744fa", "name": "Dahi"}, {"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
c91cbfe5-90ed-4374-bdb1-412fc67375bf	26372e2e-2fb8-41ed-a15e-4557dbc27118	5	breakfast	[{"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}, {"id": "e0000000-0000-0000-0000-000000000002", "name": "Aloo Gobi"}, {"id": "bfa3a2e1-6de4-4d1b-823f-7e96f34744fa", "name": "Dahi"}, {"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
8625a8f5-9935-4d29-8c6e-b3fc8b32dbd7	26372e2e-2fb8-41ed-a15e-4557dbc27118	5	lunch	[{"id": "e0000000-0000-0000-0000-000000000002", "name": "Aloo Gobi"}, {"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}, {"id": "bfa3a2e1-6de4-4d1b-823f-7e96f34744fa", "name": "Dahi"}, {"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
bee362f2-701d-4a88-ba0f-0ec68c5a1f9b	26372e2e-2fb8-41ed-a15e-4557dbc27118	6	breakfast	[{"id": "e0000000-0000-0000-0000-000000000002", "name": "Aloo Gobi"}, {"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}, {"id": "bfa3a2e1-6de4-4d1b-823f-7e96f34744fa", "name": "Dahi"}, {"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
374c87c5-0b55-49fd-9d56-e808f1647804	26372e2e-2fb8-41ed-a15e-4557dbc27118	6	lunch	[{"id": "e0000000-0000-0000-0000-000000000003", "name": "Chapati"}]	50	
d0b22e3f-a1ca-4de0-a5dd-d5611c70b6c3	26372e2e-2fb8-41ed-a15e-4557dbc27118	6	snacks	[{"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
c5f1b0bc-931d-4ac0-8ae9-11ee353c231a	26372e2e-2fb8-41ed-a15e-4557dbc27118	6	dinner	[{"id": "e0000000-0000-0000-0000-000000000001", "name": "Dal Tadka"}]	50	
\.


--
-- Data for Name: menu_weeks; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.menu_weeks (id, mess_id, week_start_date, status, published_at, created_by) FROM stdin;
26372e2e-2fb8-41ed-a15e-4557dbc27118	d0000000-0000-0000-0000-000000000001	2026-02-23	published	2026-02-28 03:02:42.318131+05:30	b0000000-0000-0000-0000-000000000001
\.


--
-- Data for Name: mess_inventory; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.mess_inventory (id, mess_id, ingredient_id, current_stock, reorder_threshold, last_updated) FROM stdin;
2719c2c4-7d93-45ce-b957-3ba78c083b6b	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000008	10.000	5.000	2026-02-28 04:06:09.685638+05:30
a044bc6b-e006-4708-a429-b61fd42227be	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000007	15.000	5.000	2026-02-28 04:06:14.07034+05:30
24d7d839-9ca0-423d-b851-8e753287926b	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000006	15.000	5.000	2026-02-28 04:06:18.529134+05:30
95b7ed67-d8d8-4464-af65-b3c51f4c6698	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000002	19.000	5.000	2026-02-28 04:06:23.735254+05:30
385d53da-23ab-4e0c-95e5-482ac6b24886	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000003	10.000	5.000	2026-02-28 04:22:22.32581+05:30
4d6e588f-7aff-407c-a6b2-3e861d3845ee	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000001	13.000	5.000	2026-02-28 04:26:13.62692+05:30
52337bbc-2c97-4af9-b47d-fffb4739c14a	d0000000-0000-0000-0000-000000000001	f0000000-0000-0000-0000-000000000005	100.000	5.000	2026-02-28 04:26:30.344567+05:30
\.


--
-- Data for Name: messes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.messes (id, org_id, name, address, coords, capacity, timezone, is_active, created_at) FROM stdin;
d0000000-0000-0000-0000-000000000001	a0000000-0000-0000-0000-000000000001	Mess A - Hostel Block 1	123 College Road, Pune	\N	150	Asia/Kolkata	t	2026-02-26 16:24:29.573051+05:30
d0000000-0000-0000-0000-000000000002	a0000000-0000-0000-0000-000000000001	Mess B - PG Complex	456 MG Road, Pune	\N	80	Asia/Kolkata	t	2026-02-26 16:24:29.573051+05:30
d0000000-0000-0000-0000-000000000003	a0000000-0000-0000-0000-000000000001	Mess C - Community Kitchen	789 Station Road, Pune	\N	200	Asia/Kolkata	t	2026-02-26 16:24:29.573051+05:30
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, user_id, type, title, body, metadata, read_at, created_at) FROM stdin;
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.organizations (id, owner_id, name, created_at) FROM stdin;
a0000000-0000-0000-0000-000000000001	b0000000-0000-0000-0000-000000000001	Demo Mess Organization	2026-02-26 16:24:29.55886+05:30
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.payments (id, invoice_id, amount, method, reference, recorded_by, paid_at) FROM stdin;
\.


--
-- Data for Name: profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.profiles (id, org_id, name, phone, email, password_hash, avatar_url, language_pref, created_at) FROM stdin;
b0000000-0000-0000-0000-000000000001	a0000000-0000-0000-0000-000000000001	Admin Owner	+91 98765 43210	admin@messmaster.com	$2a$12$o0q1l0thZaJyU1xOGmm8C.ogMn.haurVNcntP.g8rfC9FXHaKyK/6	\N	en	2026-02-26 16:24:29.561403+05:30
c733de86-bf61-4591-8a85-03c2b543b2fb	a0000000-0000-0000-0000-000000000001	Ramesh	101010101010	\N	\N	\N	en	2026-02-28 03:00:32.44579+05:30
a140ea7d-92dd-41b7-9331-3036b2a37bca	a0000000-0000-0000-0000-000000000001	Rahul	11911991919191	\N	\N	\N	en	2026-02-28 04:09:01.329952+05:30
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (id, org_id, name, permissions, is_system) FROM stdin;
c0000000-0000-0000-0000-000000000001	a0000000-0000-0000-0000-000000000001	Owner	{"all": true}	t
6fd0f2f2-ab23-4931-b519-7412935f341e	a0000000-0000-0000-0000-000000000001	Cook	{}	f
\.


--
-- Data for Name: subscriber_attendance; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.subscriber_attendance (id, mess_id, subscriber_id, date, meal_type, status, cutoff_passed, marked_by, marked_at, scan_verified) FROM stdin;
4a4cdc0d-a77e-471f-8963-aaeddeb972cf	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-28	breakfast	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:09:55.530859+05:30	f
bda98a2f-c42a-4b3f-b174-0864925bcf58	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-28	lunch	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:09:56.44968+05:30	f
bf114f7c-cdbd-409b-9f86-83687609b73a	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-28	snacks	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:09:57.269246+05:30	f
db1cd4aa-7555-47db-b7dc-c7f1efdfe913	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-28	dinner	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:09:58.36466+05:30	f
f706c939-838c-454e-a08c-0b389ee93115	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-27	breakfast	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:02.53003+05:30	f
69742a02-2578-4ce7-8e93-5608f1f774bd	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-27	lunch	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:03.1953+05:30	f
2edde46c-9e3a-494e-8629-41b5b1b778fb	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-27	snacks	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:04.180769+05:30	f
f8b653b6-2f62-4c20-b8b9-c26c31968918	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-27	dinner	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:05.324415+05:30	f
a0657c1a-a585-4b71-9614-6ae248d7072b	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-23	breakfast	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:14.172825+05:30	f
cf021671-082b-4bb0-af0c-dbc08dde106d	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-23	lunch	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:17.56946+05:30	f
391cf9ca-ebfc-4e25-9074-4f5a573bdca9	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-23	snacks	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:18.581352+05:30	f
469e7890-ef52-4eba-b4eb-9955021d6d30	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-02-23	dinner	present	f	b0000000-0000-0000-0000-000000000001	2026-02-28 04:10:19.418776+05:30	f
17ed904d-18ac-4f94-9998-68e9166487c1	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-03-02	breakfast	absent	f	b0000000-0000-0000-0000-000000000001	2026-03-02 14:08:41.310623+05:30	f
03f64ff4-79e8-4ea0-8b77-c4c34af17cc3	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-03-02	lunch	absent	f	b0000000-0000-0000-0000-000000000001	2026-03-02 14:08:42.780025+05:30	f
5d827773-d554-4543-a058-9aa239985941	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-03-02	snacks	absent	f	b0000000-0000-0000-0000-000000000001	2026-03-02 14:08:43.616398+05:30	f
55c13c72-f007-4199-9ed8-eccfe992c8c4	d0000000-0000-0000-0000-000000000001	eb243b90-bb45-4610-b08f-bc9b721a8be6	2026-03-02	dinner	absent	f	b0000000-0000-0000-0000-000000000001	2026-03-02 14:08:44.510405+05:30	f
\.


--
-- Data for Name: subscriber_feedback; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.subscriber_feedback (id, mess_id, subscriber_id, date, meal_type, rating, comment, created_at) FROM stdin;
\.


--
-- Data for Name: subscribers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.subscribers (id, mess_id, profile_id, plan_id, start_date, end_date, balance_credits, status, qr_code) FROM stdin;
eb243b90-bb45-4610-b08f-bc9b721a8be6	d0000000-0000-0000-0000-000000000001	a140ea7d-92dd-41b7-9331-3036b2a37bca	0d96e2da-1ee4-4adc-9ac4-0a6a4ffcb1a6	2026-02-27	\N	0.00	active	\N
\.


--
-- Data for Name: subscription_plans; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.subscription_plans (id, mess_id, name, meals_included, price_monthly, price_per_meal, absence_credit) FROM stdin;
0d96e2da-1ee4-4adc-9ac4-0a6a4ffcb1a6	d0000000-0000-0000-0000-000000000001	Full day	["breakfast", "lunch", "dinner", "snacks"]	2000.00	20.00	t
\.


--
-- Data for Name: suppliers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.suppliers (id, org_id, name, phone, type, items_supplied, payment_terms) FROM stdin;
\.


--
-- Data for Name: task_comments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.task_comments (id, task_id, author_id, content, created_at) FROM stdin;
\.


--
-- Data for Name: task_credits; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.task_credits (id, worker_id, task_id, credits, task_type, earned_at, month) FROM stdin;
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tasks (id, mess_id, type, title, description, assigned_to, priority, status, due_at, completed_at, linked_menu_slot_id, linked_dispatch_id, linked_lpr_id, created_by, created_at) FROM stdin;
\.


--
-- Data for Name: user_mess_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_mess_roles (id, user_id, mess_id, role_id, granted_by, granted_at) FROM stdin;
ada76291-b111-48bd-8dc7-5c03886669e3	b0000000-0000-0000-0000-000000000001	\N	c0000000-0000-0000-0000-000000000001	b0000000-0000-0000-0000-000000000001	2026-02-26 16:24:29.566397+05:30
\.


--
-- Data for Name: worker_attendance; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.worker_attendance (id, worker_id, mess_id, date, status, check_in, check_out, marked_by) FROM stdin;
226eba32-bf1c-4ef3-a6f0-7875043ee84a	c550df2e-205e-4f45-a7fd-2cdee37d65f3	d0000000-0000-0000-0000-000000000001	2026-02-28	present	2026-02-28 04:24:08.441319+05:30	\N	b0000000-0000-0000-0000-000000000001
\.


--
-- Data for Name: worker_salary_records; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.worker_salary_records (id, worker_id, month, days_present, working_days, payable_salary, paid_at, paid_by) FROM stdin;
\.


--
-- Data for Name: workers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.workers (id, mess_id, profile_id, role_id, shift_start, shift_end, salary_monthly, joining_date, status) FROM stdin;
c550df2e-205e-4f45-a7fd-2cdee37d65f3	d0000000-0000-0000-0000-000000000001	c733de86-bf61-4591-8a85-03c2b543b2fb	6fd0f2f2-ab23-4931-b519-7412935f341e	16:00:00	21:30:00	100000.00	2026-02-28	active
\.


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: central_purchase_orders central_purchase_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_purchase_orders
    ADD CONSTRAINT central_purchase_orders_pkey PRIMARY KEY (id);


--
-- Name: central_store central_store_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_store
    ADD CONSTRAINT central_store_pkey PRIMARY KEY (id);


--
-- Name: dish_ingredients dish_ingredients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_ingredients
    ADD CONSTRAINT dish_ingredients_pkey PRIMARY KEY (id);


--
-- Name: dishes dishes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dishes
    ADD CONSTRAINT dishes_pkey PRIMARY KEY (id);


--
-- Name: dispatch_orders dispatch_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_orders
    ADD CONSTRAINT dispatch_orders_pkey PRIMARY KEY (id);


--
-- Name: dispatch_stops dispatch_stops_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_stops
    ADD CONSTRAINT dispatch_stops_pkey PRIMARY KEY (id);


--
-- Name: dispatch_variances dispatch_variances_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_variances
    ADD CONSTRAINT dispatch_variances_pkey PRIMARY KEY (id);


--
-- Name: ingredients ingredients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_pkey PRIMARY KEY (id);


--
-- Name: inspection_visits inspection_visits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inspection_visits
    ADD CONSTRAINT inspection_visits_pkey PRIMARY KEY (id);


--
-- Name: inventory_txns inventory_txns_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_txns
    ADD CONSTRAINT inventory_txns_pkey PRIMARY KEY (id);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);


--
-- Name: local_purchase_requests local_purchase_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.local_purchase_requests
    ADD CONSTRAINT local_purchase_requests_pkey PRIMARY KEY (id);


--
-- Name: menu_slots menu_slots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menu_slots
    ADD CONSTRAINT menu_slots_pkey PRIMARY KEY (id);


--
-- Name: menu_weeks menu_weeks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menu_weeks
    ADD CONSTRAINT menu_weeks_pkey PRIMARY KEY (id);


--
-- Name: mess_inventory mess_inventory_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mess_inventory
    ADD CONSTRAINT mess_inventory_pkey PRIMARY KEY (id);


--
-- Name: messes messes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messes
    ADD CONSTRAINT messes_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_email_key UNIQUE (email);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);


--
-- Name: subscriber_attendance subscriber_attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_attendance
    ADD CONSTRAINT subscriber_attendance_pkey PRIMARY KEY (id);


--
-- Name: subscriber_feedback subscriber_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_feedback
    ADD CONSTRAINT subscriber_feedback_pkey PRIMARY KEY (id);


--
-- Name: subscribers subscribers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscribers
    ADD CONSTRAINT subscribers_pkey PRIMARY KEY (id);


--
-- Name: subscription_plans subscription_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscription_plans
    ADD CONSTRAINT subscription_plans_pkey PRIMARY KEY (id);


--
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);


--
-- Name: task_comments task_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_pkey PRIMARY KEY (id);


--
-- Name: task_credits task_credits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_credits
    ADD CONSTRAINT task_credits_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: user_mess_roles user_mess_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_mess_roles
    ADD CONSTRAINT user_mess_roles_pkey PRIMARY KEY (id);


--
-- Name: worker_attendance worker_attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_attendance
    ADD CONSTRAINT worker_attendance_pkey PRIMARY KEY (id);


--
-- Name: worker_salary_records worker_salary_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_salary_records
    ADD CONSTRAINT worker_salary_records_pkey PRIMARY KEY (id);


--
-- Name: workers workers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workers
    ADD CONSTRAINT workers_pkey PRIMARY KEY (id);


--
-- Name: idx_audit_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_audit_org ON public.audit_logs USING btree (org_id);


--
-- Name: idx_invoices_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_invoices_status ON public.invoices USING btree (status);


--
-- Name: idx_messes_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_messes_org ON public.messes USING btree (org_id);


--
-- Name: idx_notifications_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_user ON public.notifications USING btree (user_id);


--
-- Name: idx_profiles_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_profiles_email ON public.profiles USING btree (email);


--
-- Name: idx_profiles_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_profiles_org ON public.profiles USING btree (org_id);


--
-- Name: idx_subscriber_attendance_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subscriber_attendance_date ON public.subscriber_attendance USING btree (date);


--
-- Name: idx_subscribers_mess; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subscribers_mess ON public.subscribers USING btree (mess_id);


--
-- Name: idx_tasks_mess; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tasks_mess ON public.tasks USING btree (mess_id);


--
-- Name: idx_tasks_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tasks_status ON public.tasks USING btree (status);


--
-- Name: idx_workers_mess; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_workers_mess ON public.workers USING btree (mess_id);


--
-- Name: audit_logs audit_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.profiles(id);


--
-- Name: audit_logs audit_logs_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id);


--
-- Name: central_purchase_orders central_purchase_orders_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_purchase_orders
    ADD CONSTRAINT central_purchase_orders_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.profiles(id);


--
-- Name: central_purchase_orders central_purchase_orders_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_purchase_orders
    ADD CONSTRAINT central_purchase_orders_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: central_purchase_orders central_purchase_orders_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_purchase_orders
    ADD CONSTRAINT central_purchase_orders_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(id);


--
-- Name: central_store central_store_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_store
    ADD CONSTRAINT central_store_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id) ON DELETE CASCADE;


--
-- Name: central_store central_store_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_store
    ADD CONSTRAINT central_store_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: dish_ingredients dish_ingredients_dish_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_ingredients
    ADD CONSTRAINT dish_ingredients_dish_id_fkey FOREIGN KEY (dish_id) REFERENCES public.dishes(id) ON DELETE CASCADE;


--
-- Name: dish_ingredients dish_ingredients_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_ingredients
    ADD CONSTRAINT dish_ingredients_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id) ON DELETE CASCADE;


--
-- Name: dishes dishes_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dishes
    ADD CONSTRAINT dishes_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: dispatch_orders dispatch_orders_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_orders
    ADD CONSTRAINT dispatch_orders_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.profiles(id);


--
-- Name: dispatch_orders dispatch_orders_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_orders
    ADD CONSTRAINT dispatch_orders_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: dispatch_orders dispatch_orders_to_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_orders
    ADD CONSTRAINT dispatch_orders_to_mess_id_fkey FOREIGN KEY (to_mess_id) REFERENCES public.messes(id);


--
-- Name: dispatch_stops dispatch_stops_confirmed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_stops
    ADD CONSTRAINT dispatch_stops_confirmed_by_fkey FOREIGN KEY (confirmed_by) REFERENCES public.profiles(id);


--
-- Name: dispatch_stops dispatch_stops_dispatch_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_stops
    ADD CONSTRAINT dispatch_stops_dispatch_order_id_fkey FOREIGN KEY (dispatch_order_id) REFERENCES public.dispatch_orders(id) ON DELETE CASCADE;


--
-- Name: dispatch_stops dispatch_stops_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_stops
    ADD CONSTRAINT dispatch_stops_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id);


--
-- Name: dispatch_variances dispatch_variances_dispatch_stop_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_variances
    ADD CONSTRAINT dispatch_variances_dispatch_stop_id_fkey FOREIGN KEY (dispatch_stop_id) REFERENCES public.dispatch_stops(id) ON DELETE CASCADE;


--
-- Name: dispatch_variances dispatch_variances_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dispatch_variances
    ADD CONSTRAINT dispatch_variances_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id);


--
-- Name: organizations fk_org_owner; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT fk_org_owner FOREIGN KEY (owner_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: user_mess_roles fk_umr_mess; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_mess_roles
    ADD CONSTRAINT fk_umr_mess FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: ingredients ingredients_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: inspection_visits inspection_visits_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inspection_visits
    ADD CONSTRAINT inspection_visits_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: inspection_visits inspection_visits_visited_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inspection_visits
    ADD CONSTRAINT inspection_visits_visited_by_fkey FOREIGN KEY (visited_by) REFERENCES public.profiles(id);


--
-- Name: inventory_txns inventory_txns_done_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_txns
    ADD CONSTRAINT inventory_txns_done_by_fkey FOREIGN KEY (done_by) REFERENCES public.profiles(id);


--
-- Name: inventory_txns inventory_txns_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_txns
    ADD CONSTRAINT inventory_txns_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id);


--
-- Name: invoices invoices_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id);


--
-- Name: invoices invoices_subscriber_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_subscriber_id_fkey FOREIGN KEY (subscriber_id) REFERENCES public.subscribers(id) ON DELETE CASCADE;


--
-- Name: local_purchase_requests local_purchase_requests_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.local_purchase_requests
    ADD CONSTRAINT local_purchase_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.profiles(id);


--
-- Name: local_purchase_requests local_purchase_requests_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.local_purchase_requests
    ADD CONSTRAINT local_purchase_requests_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: local_purchase_requests local_purchase_requests_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.local_purchase_requests
    ADD CONSTRAINT local_purchase_requests_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.profiles(id);


--
-- Name: menu_slots menu_slots_menu_week_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menu_slots
    ADD CONSTRAINT menu_slots_menu_week_id_fkey FOREIGN KEY (menu_week_id) REFERENCES public.menu_weeks(id) ON DELETE CASCADE;


--
-- Name: menu_weeks menu_weeks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menu_weeks
    ADD CONSTRAINT menu_weeks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: menu_weeks menu_weeks_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.menu_weeks
    ADD CONSTRAINT menu_weeks_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: mess_inventory mess_inventory_ingredient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mess_inventory
    ADD CONSTRAINT mess_inventory_ingredient_id_fkey FOREIGN KEY (ingredient_id) REFERENCES public.ingredients(id) ON DELETE CASCADE;


--
-- Name: mess_inventory mess_inventory_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mess_inventory
    ADD CONSTRAINT mess_inventory_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: messes messes_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.messes
    ADD CONSTRAINT messes_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: payments payments_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE CASCADE;


--
-- Name: payments payments_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES public.profiles(id);


--
-- Name: profiles profiles_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: roles roles_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: subscriber_attendance subscriber_attendance_marked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_attendance
    ADD CONSTRAINT subscriber_attendance_marked_by_fkey FOREIGN KEY (marked_by) REFERENCES public.profiles(id);


--
-- Name: subscriber_attendance subscriber_attendance_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_attendance
    ADD CONSTRAINT subscriber_attendance_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: subscriber_attendance subscriber_attendance_subscriber_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_attendance
    ADD CONSTRAINT subscriber_attendance_subscriber_id_fkey FOREIGN KEY (subscriber_id) REFERENCES public.subscribers(id) ON DELETE CASCADE;


--
-- Name: subscriber_feedback subscriber_feedback_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_feedback
    ADD CONSTRAINT subscriber_feedback_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: subscriber_feedback subscriber_feedback_subscriber_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriber_feedback
    ADD CONSTRAINT subscriber_feedback_subscriber_id_fkey FOREIGN KEY (subscriber_id) REFERENCES public.subscribers(id);


--
-- Name: subscribers subscribers_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscribers
    ADD CONSTRAINT subscribers_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: subscribers subscribers_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscribers
    ADD CONSTRAINT subscribers_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.subscription_plans(id);


--
-- Name: subscribers subscribers_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscribers
    ADD CONSTRAINT subscribers_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: subscription_plans subscription_plans_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscription_plans
    ADD CONSTRAINT subscription_plans_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: suppliers suppliers_org_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_org_id_fkey FOREIGN KEY (org_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: task_comments task_comments_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.profiles(id);


--
-- Name: task_comments task_comments_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_credits task_credits_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_credits
    ADD CONSTRAINT task_credits_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_credits task_credits_worker_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_credits
    ADD CONSTRAINT task_credits_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES public.workers(id) ON DELETE CASCADE;


--
-- Name: tasks tasks_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.profiles(id);


--
-- Name: tasks tasks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: tasks tasks_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: user_mess_roles user_mess_roles_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_mess_roles
    ADD CONSTRAINT user_mess_roles_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.profiles(id);


--
-- Name: user_mess_roles user_mess_roles_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_mess_roles
    ADD CONSTRAINT user_mess_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE;


--
-- Name: user_mess_roles user_mess_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_mess_roles
    ADD CONSTRAINT user_mess_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: worker_attendance worker_attendance_marked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_attendance
    ADD CONSTRAINT worker_attendance_marked_by_fkey FOREIGN KEY (marked_by) REFERENCES public.profiles(id);


--
-- Name: worker_attendance worker_attendance_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_attendance
    ADD CONSTRAINT worker_attendance_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id);


--
-- Name: worker_attendance worker_attendance_worker_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_attendance
    ADD CONSTRAINT worker_attendance_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES public.workers(id) ON DELETE CASCADE;


--
-- Name: worker_salary_records worker_salary_records_paid_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_salary_records
    ADD CONSTRAINT worker_salary_records_paid_by_fkey FOREIGN KEY (paid_by) REFERENCES public.profiles(id);


--
-- Name: worker_salary_records worker_salary_records_worker_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.worker_salary_records
    ADD CONSTRAINT worker_salary_records_worker_id_fkey FOREIGN KEY (worker_id) REFERENCES public.workers(id) ON DELETE CASCADE;


--
-- Name: workers workers_mess_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workers
    ADD CONSTRAINT workers_mess_id_fkey FOREIGN KEY (mess_id) REFERENCES public.messes(id) ON DELETE CASCADE;


--
-- Name: workers workers_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workers
    ADD CONSTRAINT workers_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: workers workers_role_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workers
    ADD CONSTRAINT workers_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id);


--
-- PostgreSQL database dump complete
--

\unrestrict 9bMXy0xJwrig7DgRYBAx13v2uk3CCwri57qGlX42TPCXahla5U8aFWx6Oixe9m3

--
-- Database "postgis_36_sample" dump
--

--
-- PostgreSQL database dump
--

\restrict pR3d5kgQY89BLbfIwh4cEKhiestQGJ3qGyjylbeDfyb3QO0kLntHKS5H6ILeZn0

-- Dumped from database version 18.2
-- Dumped by pg_dump version 18.2

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: postgis_36_sample; Type: DATABASE; Schema: -; Owner: postgres
--

CREATE DATABASE postgis_36_sample WITH TEMPLATE = template0 ENCODING = 'UTF8' LOCALE_PROVIDER = libc LOCALE = 'English_United States.1252';


ALTER DATABASE postgis_36_sample OWNER TO postgres;

\unrestrict pR3d5kgQY89BLbfIwh4cEKhiestQGJ3qGyjylbeDfyb3QO0kLntHKS5H6ILeZn0
\connect postgis_36_sample
\restrict pR3d5kgQY89BLbfIwh4cEKhiestQGJ3qGyjylbeDfyb3QO0kLntHKS5H6ILeZn0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: postgis_36_sample; Type: DATABASE PROPERTIES; Schema: -; Owner: postgres
--

ALTER DATABASE postgis_36_sample SET search_path TO '$user', 'public', 'topology', 'tiger';


\unrestrict pR3d5kgQY89BLbfIwh4cEKhiestQGJ3qGyjylbeDfyb3QO0kLntHKS5H6ILeZn0
\connect postgis_36_sample
\restrict pR3d5kgQY89BLbfIwh4cEKhiestQGJ3qGyjylbeDfyb3QO0kLntHKS5H6ILeZn0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: tiger; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA tiger;


ALTER SCHEMA tiger OWNER TO postgres;

--
-- Name: topology; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA topology;


ALTER SCHEMA topology OWNER TO postgres;

--
-- Name: SCHEMA topology; Type: COMMENT; Schema: -; Owner: postgres
--

COMMENT ON SCHEMA topology IS 'PostGIS Topology schema';


--
-- Name: address_standardizer; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS address_standardizer WITH SCHEMA public;


--
-- Name: EXTENSION address_standardizer; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION address_standardizer IS 'Used to parse an address into constituent elements. Generally used to support geocoding address normalization step.';


--
-- Name: address_standardizer_data_us; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS address_standardizer_data_us WITH SCHEMA public;


--
-- Name: EXTENSION address_standardizer_data_us; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION address_standardizer_data_us IS 'Address Standardizer US dataset example';


--
-- Name: fuzzystrmatch; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS fuzzystrmatch WITH SCHEMA public;


--
-- Name: EXTENSION fuzzystrmatch; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION fuzzystrmatch IS 'determine similarities and distance between strings';


--
-- Name: h3; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS h3 WITH SCHEMA public;


--
-- Name: EXTENSION h3; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION h3 IS 'H3 bindings for PostgreSQL';


--
-- Name: postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;


--
-- Name: EXTENSION postgis; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis IS 'PostGIS geometry and geography spatial types and functions';


--
-- Name: postgis_raster; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis_raster WITH SCHEMA public;


--
-- Name: EXTENSION postgis_raster; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis_raster IS 'PostGIS raster types and functions';


--
-- Name: h3_postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS h3_postgis WITH SCHEMA public;


--
-- Name: EXTENSION h3_postgis; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION h3_postgis IS 'H3 PostGIS integration';


--
-- Name: mobilitydb; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS mobilitydb WITH SCHEMA public;


--
-- Name: EXTENSION mobilitydb; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION mobilitydb IS 'MobilityDB geospatial trajectory data management & analysis platform';


--
-- Name: ogr_fdw; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS ogr_fdw WITH SCHEMA public;


--
-- Name: EXTENSION ogr_fdw; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION ogr_fdw IS 'foreign-data wrapper for GIS data access';


--
-- Name: pgrouting; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgrouting WITH SCHEMA public;


--
-- Name: EXTENSION pgrouting; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgrouting IS 'pgRouting Extension';


--
-- Name: pointcloud; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pointcloud WITH SCHEMA public;


--
-- Name: EXTENSION pointcloud; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pointcloud IS 'data type for lidar point clouds';


--
-- Name: pointcloud_postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pointcloud_postgis WITH SCHEMA public;


--
-- Name: EXTENSION pointcloud_postgis; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pointcloud_postgis IS 'integration for pointcloud LIDAR data and PostGIS geometry data';


--
-- Name: postgis_sfcgal; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis_sfcgal WITH SCHEMA public;


--
-- Name: EXTENSION postgis_sfcgal; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis_sfcgal IS 'PostGIS SFCGAL functions';


--
-- Name: postgis_tiger_geocoder; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis_tiger_geocoder WITH SCHEMA tiger;


--
-- Name: EXTENSION postgis_tiger_geocoder; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis_tiger_geocoder IS 'PostGIS tiger geocoder and reverse geocoder';


--
-- Name: postgis_topology; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis_topology WITH SCHEMA topology;


--
-- Name: EXTENSION postgis_topology; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis_topology IS 'PostGIS topology spatial types and functions';


--
-- Data for Name: pointcloud_formats; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pointcloud_formats (pcid, srid, schema) FROM stdin;
\.


--
-- Data for Name: spatial_ref_sys; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.spatial_ref_sys (srid, auth_name, auth_srid, srtext, proj4text) FROM stdin;
\.


--
-- Data for Name: us_gaz; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.us_gaz (id, seq, word, stdword, token, is_custom) FROM stdin;
\.


--
-- Data for Name: us_lex; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.us_lex (id, seq, word, stdword, token, is_custom) FROM stdin;
\.


--
-- Data for Name: us_rules; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.us_rules (id, rule, is_custom) FROM stdin;
\.


--
-- Data for Name: geocode_settings; Type: TABLE DATA; Schema: tiger; Owner: postgres
--

COPY tiger.geocode_settings (name, setting, unit, category, short_desc) FROM stdin;
\.


--
-- Data for Name: pagc_gaz; Type: TABLE DATA; Schema: tiger; Owner: postgres
--

COPY tiger.pagc_gaz (id, seq, word, stdword, token, is_custom) FROM stdin;
\.


--
-- Data for Name: pagc_lex; Type: TABLE DATA; Schema: tiger; Owner: postgres
--

COPY tiger.pagc_lex (id, seq, word, stdword, token, is_custom) FROM stdin;
\.


--
-- Data for Name: pagc_rules; Type: TABLE DATA; Schema: tiger; Owner: postgres
--

COPY tiger.pagc_rules (id, rule, is_custom) FROM stdin;
\.


--
-- Data for Name: topology; Type: TABLE DATA; Schema: topology; Owner: postgres
--

COPY topology.topology (id, name, srid, "precision", hasz, useslargeids) FROM stdin;
\.


--
-- Data for Name: layer; Type: TABLE DATA; Schema: topology; Owner: postgres
--

COPY topology.layer (topology_id, layer_id, schema_name, table_name, feature_column, feature_type, level, child_id) FROM stdin;
\.


--
-- Name: topology_id_seq; Type: SEQUENCE SET; Schema: topology; Owner: postgres
--

SELECT pg_catalog.setval('topology.topology_id_seq', 1, false);


--
-- PostgreSQL database dump complete
--

\unrestrict pR3d5kgQY89BLbfIwh4cEKhiestQGJ3qGyjylbeDfyb3QO0kLntHKS5H6ILeZn0

--
-- Database "postgres" dump
--

\connect postgres

--
-- PostgreSQL database dump
--

\restrict OMJxexjW2h8IqpuGaxYjdpAxHufygdmY16yJjNsN5uipaeAAt1IrL98ZZx1hlk0

-- Dumped from database version 18.2
-- Dumped by pg_dump version 18.2

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- PostgreSQL database dump complete
--

\unrestrict OMJxexjW2h8IqpuGaxYjdpAxHufygdmY16yJjNsN5uipaeAAt1IrL98ZZx1hlk0

--
-- PostgreSQL database cluster dump complete
--

