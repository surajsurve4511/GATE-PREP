--
-- PostgreSQL database dump
--

\restrict MoCGcFxYOodloqo25Cm4uzJhhApjudKYUa9RhEXdwbEvypiv0oJViSDauNk1o4T

-- Dumped from database version 18.3 (Ubuntu 18.3-1.pgdg24.04+1)
-- Dumped by pg_dump version 18.3 (Ubuntu 18.3-1.pgdg24.04+1)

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.courses (
    id integer NOT NULL,
    code character varying(10) NOT NULL,
    name character varying(100) NOT NULL
);


--
-- Name: library_paths; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.library_paths (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    path text NOT NULL,
    type character varying(50),
    category character varying(50),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: paper_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paper_progress (
    id integer NOT NULL,
    year integer NOT NULL,
    stream character varying(10) NOT NULL,
    is_solved boolean DEFAULT false
);


--
-- Name: playlist_videos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.playlist_videos (
    id character varying(255) NOT NULL,
    playlist_id character varying(255),
    title character varying(255),
    thumbnail text,
    is_completed boolean DEFAULT false,
    "position" integer
);


--
-- Name: playlists; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.playlists (
    id character varying(255) NOT NULL,
    title character varying(255) DEFAULT NULL::character varying,
    url text,
    thumbnail text,
    subject_id character varying(50) DEFAULT NULL::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: resources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.resources (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    type character varying(50),
    url text,
    subject_id character varying(50),
    category character varying(50),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: study_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.study_sessions (
    id integer NOT NULL,
    start_time timestamp without time zone,
    end_time timestamp without time zone,
    duration integer,
    mode character varying(20),
    session_label character varying(255),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: subjects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subjects (
    id integer NOT NULL,
    course_id integer,
    name character varying(100) NOT NULL,
    weightage character varying(50)
);


--
-- Name: syllabus_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.syllabus_progress (
    topic_id character varying(255) NOT NULL,
    is_completed boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: todos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.todos (
    id integer NOT NULL,
    text character varying(255) NOT NULL,
    is_done boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: topic_pyq_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.topic_pyq_progress (
    id integer NOT NULL,
    topic_name character varying(255) NOT NULL,
    year character varying(10) NOT NULL,
    is_solved boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.topics (
    id integer NOT NULL,
    subject_id integer,
    name character varying(255) NOT NULL,
    status character varying(30) DEFAULT 'NOT_STARTED'::character varying
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username character varying(50) NOT NULL,
    target_exam character varying(20) DEFAULT 'BOTH'::character varying
);


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.courses (id, code, name) FROM stdin;
1	CS	Computer Science and Information Technology
2	DA	Data Science and Artificial Intelligence
\.


--
-- Data for Name: library_paths; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.library_paths (id, name, path, type, category, created_at) FROM stdin;
1	Previous Year Question Papers	C:\\Suraj\\My_files\\Career\\GATE EXAM\\GATE 2026\\Question Paper Bank	FOLDER	PYQ	2026-03-18 00:05:25.996499
2	Books and Notes	C:\\Suraj\\My_files\\Career\\GATE EXAM\\Books and Notes	FOLDER	BOOKS	2026-03-18 00:05:25.998075
3	New Books (2026)	C:\\Suraj\\My_files\\Career\\GATE EXAM\\GATE 2026\\Books	FOLDER	BOOKS	2026-03-18 00:05:25.999545
4	DA 2026 Syllabus	C:\\Suraj\\My_files\\Career\\GATE EXAM\\GATE 2026\\DA_2026_Syllabus.pdf	FILE	SYLLABUS	2026-03-18 00:05:26.001174
5	CS 2026 Syllabus	C:\\Suraj\\My_files\\Career\\GATE EXAM\\GATE 2026\\CS_2026_Syllabus.pdf	FILE	SYLLABUS	2026-03-18 00:05:26.003364
\.


--
-- Data for Name: paper_progress; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.paper_progress (id, year, stream, is_solved) FROM stdin;
1	2024	CS	f
\.


--
-- Data for Name: playlist_videos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.playlist_videos (id, playlist_id, title, thumbnail, is_completed, "position") FROM stdin;
_asuYICIoy8	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	2c  Summary So far  | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/_asuYICIoy8/hqdefault.jpg	t	5
_HrwNIPqdvY	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	2b. Filling the Space Part-2 | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/_HrwNIPqdvY/hqdefault.jpg	t	4
_LG4CiM-_II	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L51 | More on Continuous Random Variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/_LG4CiM-_II/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBGwZ5Xay9wKybCcvSecwULrrJT8g	f	45
_OeAE3MtHzo	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	DBMS 05 - Key Concepts & Finding Number of Candidate keys 04 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/_OeAE3MtHzo/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLD5GjVUsCdSp-cV1oyxedbfaaSELQ	t	4
_SnQFJMlRxM	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 9c.  Symmetric Matrices has n LI Eigen Vectors | Symmetric Matrices Are Blessing in Disguise	https://i.ytimg.com/vi/_SnQFJMlRxM/hqdefault.jpg	t	33
_y0iAuRlolI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 8: More on Linear Transformation  | Many Questions | GATE DA | Sachin Mittal | GO Classes LA	https://i.ytimg.com/vi/_y0iAuRlolI/hqdefault.jpg	t	49
-iRIIXx49rw	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 08 | Minimal Cover | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/-iRIIXx49rw/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLD0tOj53fNJA-OCf58sXJ7jOocJTw	t	7
01V0f5SM6Kc	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE Preparation | Computer Network | Routing and Flooding, Types of Routing Algo | Lec 19	https://i.ytimg.com/vi/01V0f5SM6Kc/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLDcOA_OzP1--Tf_cHa-G6GPpYSJaA	f	7
0cxQy1yPZhY	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | ICMP, Traceroute | Lec 18 | GATE CSE	https://i.ytimg.com/vi/0cxQy1yPZhY/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLBwatcMOlC3p_IvmL8BU5ZJzdJoUA	f	8
0xOzJXQ5RDI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	1c. Linearly Independent and Linearly Dependent in Linear Algebra | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/0xOzJXQ5RDI/hqdefault.jpg	t	2
1mEU0qANWwI	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L18 | Introduction to Expectation | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/1mEU0qANWwI/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCxhud6ppObHQ5UKr-th9RpjMsGlw	f	17
1piF2AwNNSQ	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L46 | Joint Distributions | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/1piF2AwNNSQ/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDvVR207dBFgsQCM3PBl9CzhfiJ4g	f	46
1ROTgo_Uwsw	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 8  Linear Regression and Gradient Descent | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/1ROTgo_Uwsw/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLDWCPxvbrilYuwlKG3_Sfw2OWm8Mw	f	7
1sR3SLvoVCI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	6e. [Optional]  Row Reduced Echelon Form of a Matrix | Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/1sR3SLvoVCI/hqdefault.jpg	t	25
2jV9T276xOs	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | Subnet | Mask | Routing | Computer Science	https://i.ytimg.com/vi/2jV9T276xOs/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLBFeoOOv--2YIQoXMnf0Yph6a33ug	f	24
2ubinT7LEp4	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Geometry of Singular Value Decomposition (SVD) | GO Classes DA	https://i.ytimg.com/vi/2ubinT7LEp4/hqdefault.jpg	f	67
35FYRL1kD28	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L41 | Statistics - Mean, Mode & Median | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/35FYRL1kD28/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCH04LD4D9tRFwMFjr3hTqn4-RjxQ	f	40
3KWIQXWYIcM	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 01 | Introduction of DBMS | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/3KWIQXWYIcM/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLA4MUeAvXuYHsWJsmYFQKCqCmy_aA	t	0
3X4d4X8oscM	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	4c  GATE 2014 Question | Rank One Matrix | Linear Algebra | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/3X4d4X8oscM/hqdefault.jpg	t	12
3YZtHcnZR1M	PLgjejdknTfWNZIBANmQkxVgZjynu_31Wk	ML Marathons: Lecture 3 | Many Questions on Linear Regression | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/3YZtHcnZR1M/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBbcsLdDZ2YpKWDGSinBMlL1CnxSQ	f	2
4g7ErLcK1Tg	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 9d. Eigenvalues and Determinants Got Some Tricks Up Their Sleeve | Linear Algebra | Sachin	https://i.ytimg.com/vi/4g7ErLcK1Tg/hqdefault.jpg	t	34
4hhsjVgUEHQ	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 4  The First Class on Machine Learning  | Simple Linear Regression | Sachin Mittal	https://i.ytimg.com/vi/4hhsjVgUEHQ/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLBVIYi96ze9P6Y7U7dwZbs7nmLg4g	f	3
5pUL1GdDCUQ	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 21: SVD Quiz Solution | Number of Different SVDs | GATE DA  Linear Algebra Module-2 | Sachin	https://i.ytimg.com/vi/5pUL1GdDCUQ/hqdefault.jpg	f	63
5ZukXVDD1gI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 18: Orthogonal Projection | GATE DA |  Linear Algebra Sachin Mittal	https://i.ytimg.com/vi/5ZukXVDD1gI/hqdefault.jpg	f	60
62s3jQATL7A	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 11b:  Summary So Far | Linear Transformation | GATE DA | Sachin Mittal	https://i.ytimg.com/vi/62s3jQATL7A/hqdefault.jpg	f	53
6aLTcMdRF8g	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 15 | Transaction Concept | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/6aLTcMdRF8g/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLC3cCp_NboX--EHi6T4fzgGTb9qBw	f	14
6iSoj9KuIeE	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 19 | Finding Number of Conflict Serializable Schedule | Gate | CS & IT	https://i.ytimg.com/vi/6iSoj9KuIeE/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBtI3EOiMajx3-tNK2eX4BKoLLxJA	f	18
6zMHzfInQa8	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L7 | Problem Solving | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/6zMHzfInQa8/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLA9gdVW45wc_ZZrkImSG9A2gU9RsA	t	6
7LMRAjiT6-Q	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | VLSM, CIDR, CIDR Subnetting And VLSM In CIDR | Computer Science	https://i.ytimg.com/vi/7LMRAjiT6-Q/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLDYI_tmU6JNciRh7KIsAf4JHu0uWw	f	23
7vuYUDFaePw	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L39 | Normal Distribution Problem Solving | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/7vuYUDFaePw/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLA8MiiXILxFWea4v0-cYBoWTNkpkA	f	38
88L5yUlbn9k	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 17 | Serializable Schedule(Conflict & View ) - 2 | Gate 2024 | CS & IT	https://i.ytimg.com/vi/88L5yUlbn9k/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBvLUQ35BtwglFNIWJhs5Mp5eHJzg	f	16
8CVvEtCtwNI	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L44 | Intro to Conditional Expectation | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/8CVvEtCtwNI/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBKkFDUu6EpPNLUIU72a7iNCw2dzQ	f	43
8IdqDTVlMFQ	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L33 | Problems on Binomial Random Variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/8IdqDTVlMFQ/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAt8tEfsv6wCSc2CFgIy-HA3LwJqg	f	32
8LT1TK2mSCI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 9a.  Linearly Independent Eigen Vectors with Repeating Eigenvalues | Interesting Examples	https://i.ytimg.com/vi/8LT1TK2mSCI/hqdefault.jpg	t	31
8XDNckIcZ0A	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 31 | File Org & Indexing - 02 | Gate 2024 Series YT | CS & IT	https://i.ytimg.com/vi/8XDNckIcZ0A/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDDfQuEQJ2nPZHXc1wIzVXUUbzxiA	f	30
9hz7m6B_LW8	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	10d.  Relationship Between Eigen Values of AB and BA | A Concept Asked Many Times in Interviews	https://i.ytimg.com/vi/9hz7m6B_LW8/hqdefault.jpg	t	38
9JkrspZ84sQ	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | ARP, Special Address 127 | Lec 16 | GATE CSE	https://i.ytimg.com/vi/9JkrspZ84sQ/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLCuAC9Jm4N-t4GepRSuCLeZSuLeFQ	f	10
9Z6zZElgj7Y	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 7C  Cramer's Rule | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/9Z6zZElgj7Y/hqdefault.jpg	t	27
aykfVwWBhzk	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | IPV4 | Lec 13 | GATE 2025 CSE	https://i.ytimg.com/vi/aykfVwWBhzk/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLC0YWortSJHha_cHMUE33jhwqJZRQ	f	13
BgBeNoD4BSE	PLgjejdknTfWNsAi8h_luPHWe8v5UH6P6w	Second Derivative Test | Differentiability | Maxima Minima | Concave up or Down | GATE CSE & DA	https://i.ytimg.com/vi/BgBeNoD4BSE/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLD2S72ID-FuvF49dym9F_Xd6ikIzw	f	2
bgkKfu7c0F0	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L50 | Correlation & Problems | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/bgkKfu7c0F0/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLANCKqZxMSxcsl0XwG28LF_WHAx5Q	f	50
bgME9SyXgTQ	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L5 | Introduction to Tree Diagram | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/bgME9SyXgTQ/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAGogKVq2lWO4h-jXjb7dIa39VrvA	t	4
BjpZXWhbkgs	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 10 | Properties of Decomposition - 2 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/BjpZXWhbkgs/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLC0cXN2RI4W7xQ48Rh2JTn3jNYFEQ	t	9
BlufhwPPz5M	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L29 | Problem solving on Variance | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/BlufhwPPz5M/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLB7PJl-jRL1ygwPAeJjNvOeayyfEA	f	28
BNjaE7awBpI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	6d  [OPTIONAL]  How Elementary \\"ROW\\" Operations Lead to Linearly Independent \\"Columns\\"? | GO Classes	https://i.ytimg.com/vi/BNjaE7awBpI/hqdefault.jpg	t	24
bNRyvfgfKYg	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 11  Overfitting and Underfitting Definitions | GO Classes | Sachin Mittal | Machine Learning	https://i.ytimg.com/vi/bNRyvfgfKYg/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLA-t4JHJ2JyIeGIaWqGkKK_u2hZlg	f	10
Bo-qIL57A9c	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 3  Subspaces of Matrix A  Column and Null Space	https://i.ytimg.com/vi/Bo-qIL57A9c/hqdefault.jpg	t	44
BP7iUeZsRN4	PLgjejdknTfWNZIBANmQkxVgZjynu_31Wk	ML Marathons: Lecture 2 | Simple Linear Regression | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/BP7iUeZsRN4/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBBk6c4iAR210ANxyTY0HdtJbKqKQ	f	1
bquV5Ni24Yo	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	5b.  Gaussian Elimination | Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/bquV5Ni24Yo/hqdefault.jpg	t	17
bSmREV3vJiU	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L37 | Continuous Uniform Distribution | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/bSmREV3vJiU/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBmT3MMfSkGOQoD_5OjqmmiyV9uhA	f	36
BT2Rjj8Fe5o	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 13 | Normal Form- 3 | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/BT2Rjj8Fe5o/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCJTkNcHlvn7zlU690UwvrxOJi2WA	t	12
Bt9NkH4za-Q	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L22 | Expectation of Function of RV's | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/Bt9NkH4za-Q/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCTvuoNxNUReKWkdmfIlf4myZ18Xw	f	21
BTb7PRX2OJQ	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 5: Four Fundamental Subspaces | Many Questions | Gilbert Strang Favourite Topic | LA	https://i.ytimg.com/vi/BTb7PRX2OJQ/hqdefault.jpg	t	46
bZZ2UfJMIuA	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 16: Geometry of Singular Value Decomposition | SVD | GATE DA |  Linear Algebra Sachin Mittal	https://i.ytimg.com/vi/bZZ2UfJMIuA/hqdefault.jpg	f	58
Ca6AWNkJaXw	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 8a. Introduction to Eigenvalues and Eigenvectors | Geometric Interpretations |Linear Algebra	https://i.ytimg.com/vi/Ca6AWNkJaXw/hqdefault.jpg	t	28
cvG8W3Fncgw	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 24: Positive Definite Matrix And Quadratic Forms of Matrices|GATE DA Linear Algebra Module-2	https://i.ytimg.com/vi/cvG8W3Fncgw/hqdefault.jpg	f	66
dKjGttmx-qg	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L23 | Expectation Tricky Questions | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/dKjGttmx-qg/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBtxkRbodFSSMLMrC6mwp5e7bC4_g	f	22
MIcNv4Q91L4	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	5d  Finally Solving Ax=b | Five Different Questions | Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/MIcNv4Q91L4/hqdefault.jpg	t	19
dq4NZkhtHkM	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 11 | Normal Form- 1 | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/dq4NZkhtHkM/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCQXwSEiL6INJ1dzqVAK7qATKK0aQ	t	10
DQKf2aEQ_vk	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	4f.  GATE 2017 Question | Linear Algebra | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/DQKf2aEQ_vk/hqdefault.jpg	t	15
DrCeIbpfuzE	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	1a. Why Study Linear Algebra | The Importance of Linear Algebra in Machine Learning | Sachin Mittal	https://i.ytimg.com/vi/DrCeIbpfuzE/hqdefault.jpg	t	0
dYJIRi4Ynks	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L42 | My LinkedIn Interview Question | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/dYJIRi4Ynks/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCsM8qFWO9WAgpYOjm636M_BTfbVQ	f	41
DZunPtS3E6Q	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L26 | Expectation Problem Solving | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/DZunPtS3E6Q/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBsyaHR-Fx-00frK4mpsIe0Bko3vg	f	25
E6lnInX5BIk	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L14 | Problem Solving on Random Variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/E6lnInX5BIk/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBUoavusuC3opudLv-8u5KKtw3OSw	f	13
E925tVNiolM	PLgjejdknTfWNsAi8h_luPHWe8v5UH6P6w	Recap (or Revision) Differentiability | Definition of Differentiability |  Calculus for GATE DA	https://i.ytimg.com/vi/E925tVNiolM/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDTTfrNkzwRpLMBrtUlTMsjHsgYmw	f	3
EbjHo08j80E	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 2 Fitting the Best Line on Many Points | An Optimisation View Points | Machine Learning | DA	https://i.ytimg.com/vi/EbjHo08j80E/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLA7giYUiLjqPzEDDx2ntJz12XF1tQ	f	1
Ed7rDFvLTJQ	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	10b.  Questions on Relationship Between Rank and Eigen Values | Linear Algebra | GO Classes | Sachin	https://i.ytimg.com/vi/Ed7rDFvLTJQ/hqdefault.jpg	t	36
Ei2Vst5YFmk	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 29 | Structured Query Language(SQL) - 02 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/Ei2Vst5YFmk/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDB6o7xr4MsG_pZ1BONWcTaIK5CbA	f	28
EiLgssX-lXw	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L35 | Discrete Uniform Random Variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/EiLgssX-lXw/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAZPGEG1n2F59bjDUJhKhzdu5yiAA	f	34
eOMv_Fio4-4	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L34 | Poisson Random Variable | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/eOMv_Fio4-4/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCJp5gZGODTc5V1RsUdu3UTyEbBdw	f	33
eTEEmAo7xuU	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L1 | Introduction to Probability | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/eTEEmAo7xuU/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLADNSXLRYtvxMGtVvEpfq7L9hfg4w	t	0
FBNU4-LKxYY	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 27 | Relational Algebra- 2 | CS & IT | GATE 2024 Series	https://i.ytimg.com/vi/FBNU4-LKxYY/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCaaDA7xE9h_j6cJ2YLK0W7VitnvQ	f	26
FmOtnzvJAAs	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | Error Control | GATE CSE | Lec 08	https://i.ytimg.com/vi/FmOtnzvJAAs/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLAe46OZLUZvZcpcvcuaRPt3D9I3zg	f	18
FuIcltwfeDg	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | Delays, Flow Control - Stop and Wait | GATE CSE | Lec 5	https://i.ytimg.com/vi/FuIcltwfeDg/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLB3xmx1BnQyZwJ5PTl4cDioCcSipA	f	21
g0-B-HV1uVA	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 7: Introduction to Linear Transformation | Treating matrix as Transformation | GATE DA	https://i.ytimg.com/vi/g0-B-HV1uVA/hqdefault.jpg	t	48
GLRQ-O0pB94	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L17 | Discrete Random Variables Problems | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/GLRQ-O0pB94/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBo8tOR0GR4yVr9ePIeLXid2ac5Aw	f	16
gLSs0Bmymvg	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L3 | Introduction to Conditional Probability | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/gLSs0Bmymvg/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLChrF6UxFyhDrHCNYAHu6UaHffXDQ	t	2
gwdEwvi39kE	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	3a  Why Solving System Of Linear Equations| Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/gwdEwvi39kE/hqdefault.jpg	t	7
h-EOEIlZFAs	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | Network Layer, Transport Layer | GATE CSE | Lec 10	https://i.ytimg.com/vi/h-EOEIlZFAs/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLAWfrngYywkPuu_mgUMfyKnXkAenw	f	16
hCbftjR_JE8	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L21 | MIT & GATE Question on Expectation | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/hCbftjR_JE8/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCXUOWktnrn-qlZGluteJVmVSjzDA	f	20
hdv29H9YmSA	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 3  A Linear Algebra View to Fit the Best Line  | Machine Learning | Linear Regression	https://i.ytimg.com/vi/hdv29H9YmSA/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLBaOa_0h0VQZuDGx64u7LnnSBedhg	f	2
hEcEN-wHgqg	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 7  More Questions on Multiple Linear Regression | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/hEcEN-wHgqg/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLDro2YPL0oX7n_Xtey9RhaCkytBAQ	f	6
hKrBPGYEN-g	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 10  MANY Questions on Polynomial Regression | GO Classes | Sachin Mittal | Machine Learning	https://i.ytimg.com/vi/hKrBPGYEN-g/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLA_pUiJCvqI2lO0R3nMbiTeunIngA	f	9
hKYSWOIlSlQ	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L30 | More Questions on Variance| Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/hKYSWOIlSlQ/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCYwoofEL2CNhLT6T9SI8Fn9mImIg	f	29
hp27mFL8bCE	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | Access Control Methods and Problems | GATE CSE | Lec 7	https://i.ytimg.com/vi/hp27mFL8bCE/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLCi0veQ53cl0DKv3wLOgwZyNGZsIQ	f	19
HT-u-uUkPlA	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE Preparation | Computer Network | Introduction to Congestion Control | Lec 23	https://i.ytimg.com/vi/HT-u-uUkPlA/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLAqtWCoIguDPfHlwPsIRHW8mn228Q	f	3
hUU3u_NTaLo	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 12 | Normal Form- 2 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/hUU3u_NTaLo/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCO__B6prQLAOBbxOMqMo2Mt8O86g	t	11
i-0zxfW1ahY	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L20 | Expectation as Center of Mass (Physics)| Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/i-0zxfW1ahY/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLD8DL3fnpSFujlD2G1F30KDihga7Q	f	19
iWNYw2S8274	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	2d. A New Approach to Multiply a Matrix and a Vector | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/iWNYw2S8274/hqdefault.jpg	t	6
J0CbBput6Qg	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | TCP Header, Retransmission in TCP | Lec 20 | GATE CSE	https://i.ytimg.com/vi/J0CbBput6Qg/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLDAjERlHGOLeas_wZ4f8PAdawwYow	f	4
jCyLMFyr1Q8	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 8b. x is EigenVector then kx is also  EigenVector | Characteristic Equation | Linear Algebra	https://i.ytimg.com/vi/jCyLMFyr1Q8/hqdefault.jpg	t	29
JdHq_wX8Rro	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	6c  Few Questions Related to Rank (A) and Number of Solutions | Sachin Mittal | Linear Algebra	https://i.ytimg.com/vi/JdHq_wX8Rro/hqdefault.jpg	t	23
JfMyZE55V7w	PLgjejdknTfWNZIBANmQkxVgZjynu_31Wk	ML Marathons: Lecture 1 | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/JfMyZE55V7w/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLB4ZtXaKMriMhdQazx754q8oZ6tOw	f	0
JKh7Bg1PKx8	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	1b. Linear Algebra for GATE and in IIT Interviews  | MTech Research Interviews | Sachin Mittal	https://i.ytimg.com/vi/JKh7Bg1PKx8/hqdefault.jpg	t	1
jnfN38aXKGc	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE | Computer Network | Congestion Control Algo with Example, TCP Timers | Lec 24	https://i.ytimg.com/vi/jnfN38aXKGc/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLD_0Z0_MH7WIIPgotI8rGGspmB4Dg	f	2
JqNqu_3fYio	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | Pipe, Sliding Window, Go-Back-N, SR | GATE CSE | Lec 06	https://i.ytimg.com/vi/JqNqu_3fYio/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLAko_MVGelaQcDVABzbP21aWX0clQ	f	20
JT3yq6ni6EY	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 23: Operations using Partition Matrix or Block Matrix | GATE DA  Linear Algebra Module-2	https://i.ytimg.com/vi/JT3yq6ni6EY/hqdefault.jpg	f	65
jvaEzomS31g	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 9b.  Three Different Examples With Repeating Lambda | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/jvaEzomS31g/hqdefault.jpg	t	32
k--WeoBRCY8	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	3c. Understanding Ax=b intuitively | Many Intuitive questions |  Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/k--WeoBRCY8/hqdefault.jpg	t	9
K0xngKb_zXI	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L10 | Conditional Independence | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/K0xngKb_zXI/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCAl3y1zZevXR_z53guUCMsKjzxdg	f	9
KGv8Zyzo7HU	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System | ER Model Concept & Conversion of ER Model to RDBMS | Gate 2024 | IT	https://i.ytimg.com/vi/KGv8Zyzo7HU/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAIrgwDGC9RFCwabEid3iUg8X5wuQ	f	23
KICodegbzzs	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	5c. Rank Of a Matrix | GATE 1994 Question | Rank Nullity Theorem | Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/KICodegbzzs/hqdefault.jpg	t	18
kiZ81slPHHk	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	2a. Filling the space | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/kiZ81slPHHk/hqdefault.jpg	t	3
kP1E3AoLnIw	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 02 | Key Concepts & Finding Number of Candidate keys | Gate 2024 |CS & IT	https://i.ytimg.com/vi/kP1E3AoLnIw/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLB27TYgYOp8fiKzo2kF3vR38PjcSg	t	1
KxVl2jcwoT0	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L25 | Expectation problem solving | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/KxVl2jcwoT0/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBi6kC8hla6R2h99Shl25cmcxUYsA	f	24
KzIuA1sYtvM	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE | Computer Networks | UDP, DNS, HTTP, FTP, SMTP, POP, and Network Devices | Lec 26	https://i.ytimg.com/vi/KzIuA1sYtvM/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLBRH7EnWMeEiIZy5QfgnxLbxpR7Gw	f	0
L12gcqyhiq0	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 1 Introduction Machine Learning in Layman Terms |GO Classes| GATE DA | Simplest Introduction	https://i.ytimg.com/vi/L12gcqyhiq0/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLA45yGW612RKH29PwAGse1B15wMhg	f	0
LKCb2xBh_F0	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 15: Relationship Between Four Fundamental Subspaces and SVD |  Linear Algebra |Sachin Mittal	https://i.ytimg.com/vi/LKCb2xBh_F0/hqdefault.jpg	f	57
lQ-johT9_aA	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L48 | Introduction to Covariance | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/lQ-johT9_aA/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDyfVtgK3lAnLIinl5p-RAmVcL5tg	f	48
lu2uFP7weEc	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	10c.  Cayley-Hamilton Theorem | Compute Powers of a Matrix Using Its Own Characteristic Polynomial	https://i.ytimg.com/vi/lu2uFP7weEc/hqdefault.jpg	t	37
lUC-7VfeQ5c	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	DBMS 06 | Key Concepts & Finding Number of Candidate keys 05 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/lUC-7VfeQ5c/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLB2364iTD5l01YkM89QkgEcr3hkHw	t	5
mcwNUN4jOns	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L12 | Introduction to Random Variables| Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/mcwNUN4jOns/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLD0Dhs4q2DBfOoa2NoRd6m3FZLs2w	f	11
MesPYPsDXMw	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 7a.  Determinant of a Matrix | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/MesPYPsDXMw/hqdefault.jpg	t	26
mGNAachTQCY	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 22 | Lock Based Protocol 02 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/mGNAachTQCY/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDJxowR6qH8qXOwM9cuV1bWtx8CDQ	f	21
miLGC0Mny_I	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L31 | Discrete & Continuous Random variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/miLGC0Mny_I/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLA5Cnr1XIbYZxXfzHd-A_lK_BquHw	f	30
MvE3jMyRVVQ	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L4 | Conditional Probability Problem Solving | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/MvE3jMyRVVQ/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDDz08JBRd6UgM84tyjk-4PS0lu-g	t	3
mzK9Oaaz3hM	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L11 |  Properties of Independence & Problems | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/mzK9Oaaz3hM/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBIQbbiYtG8v7-JBshZqPAUjc2ClA	f	10
mZoyQF0R1ek	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network 04 : Supernetting, Private IP Addresses | Computer Science	https://i.ytimg.com/vi/mZoyQF0R1ek/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLDL8Iguxx69Ygrbq08GR6s0T1oaig	f	22
N3q2O3Qfvaw	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	5e. Understanding Parametric form of Solution of Ax = b |  Infinite Solutions | Linear Algebra	https://i.ytimg.com/vi/N3q2O3Qfvaw/hqdefault.jpg	t	20
nc2R02i3FUs	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	4d. Two More Conceptual Questions | Flow Chart for Solutions of Ax = b | Linear Algebra | Sachin Sir	https://i.ytimg.com/vi/nc2R02i3FUs/hqdefault.jpg	t	13
nCRWzPc8oV8	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	4a  Multiplying 2 Matrices | My Walmart Interview Question | Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/nCRWzPc8oV8/hqdefault.jpg	t	10
NMnsnsqKH8c	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 20 | Recoverable Schedule | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/NMnsnsqKH8c/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCLyLu4FofcP7ydUcKIRt10TOlmSw	f	19
nokVaQOeSrk	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 32 | File Org & Indexing - 03 | CS & IT | Gate 2024	https://i.ytimg.com/vi/nokVaQOeSrk/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCDt2g-ldl6pKqqT0bSG6I6EEVWzQ	f	31
NyOMkJrpMNE	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE | Computer Network | Segmentation and Fragmentation Basic, Fragmentation | Lec 14	https://i.ytimg.com/vi/NyOMkJrpMNE/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLCTBbtq44EE8-oB_d-MipRj3QlB2Q	f	12
Nzh-KOpxUvs	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 26 | Relational Algebra- 1 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/Nzh-KOpxUvs/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAKSg4pCANdrg0dF8eJbzywTu9aTw	f	25
NzvDssZkqu4	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 09 | Properties of Decomposition | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/NzvDssZkqu4/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCSXsvJgLllM8Izn0IePPaF1NZy0Q	t	8
o7dFCvsSZdk	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | DVR, Count to Infinity | Lec 20 | GATE 2026 CSE	https://i.ytimg.com/vi/o7dFCvsSZdk/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLBWyS7sx2E4TO4YsRYRP0L1rDbPsQ	f	6
OEZuKeQEhcw	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L38 | Introduction  to Normal Distribution | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/OEZuKeQEhcw/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAIkpaHQyEgB0B0PyhnEzjmniaSZg	f	37
OkpGNeymO7k	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 21 | Lock Based Protocol 01 | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/OkpGNeymO7k/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBows7ZAV--kVqr1iFVmhhCd8PP6w	f	20
OtxDAPLXnTg	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Module 2 Lecture 1 : Introduction to Vector Spaces  Subspaces  Basis  and Span | GO Classes	https://i.ytimg.com/vi/OtxDAPLXnTg/hqdefault.jpg	t	42
PAat5sF1shc	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 11a.  LU Decomposition | Shortcut to Find Decomposition | Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/PAat5sF1shc/hqdefault.jpg	t	40
PWkYich2314	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L13 | Problem Solving on Random Variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/PWkYich2314/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDssyUWUtltP0ScfBjezSXWqHPOwg	f	12
Q2n75ntp6PA	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L15 | Types of Random Variables  | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/Q2n75ntp6PA/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCHFcAZ2n6h4PqChJrxxZfwF0IABg	f	14
Q7GQdKiyI54	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 12: Similar Matrices and Diagonalization  | GO Classes Linear Algebra for GATE DA	https://i.ytimg.com/vi/Q7GQdKiyI54/hqdefault.jpg	f	54
QbgxGhZq7ec	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE Preparation | Computer Network | Split Horizon, LSR  | Lec 21	https://i.ytimg.com/vi/QbgxGhZq7ec/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLCdOsMUr7hFpIjlhAD86ljov1wO4w	f	5
QsyyQBjkyoM	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 28 | Structured Query Language (SQL) - 01 | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/QsyyQBjkyoM/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAhKXkv0LjZbNjHoymvNMenn8DA2g	f	27
qYWt9jovZJs	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 5  Many Questions on Simple Linear Regression    | Machine Learning | Linear Regression	https://i.ytimg.com/vi/qYWt9jovZJs/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLCEybbSLy3EFyiqNMkyM9fmommi5g	f	4
r4UdRFHLIUs	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 19: Projection onto Subspace | GATE DA |  Linear Algebra  | Sachin Mittal	https://i.ytimg.com/vi/r4UdRFHLIUs/hqdefault.jpg	f	61
R7HsuQXI6yo	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L9 | Independence of Events | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/R7HsuQXI6yo/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBMIrg3z5Z6jUpqEvMUwfnKSWNxfw	f	8
r9wiX-bppuE	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	6a  GATE 2021 Question | Free Variables in Non Homogeneous | Linear Algebra	https://i.ytimg.com/vi/r9wiX-bppuE/hqdefault.jpg	t	21
rBjnj9h6Eb4	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L24 |  Problem Solving on Expectation | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/rBjnj9h6Eb4/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDnENEjJkttNcE-H0Fe4zH1lRQfAg	f	23
rFYr4V3zFxQ	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 20: Projection Matrix | GATE DA |  Linear Algebra  | Sachin Mittal	https://i.ytimg.com/vi/rFYr4V3zFxQ/hqdefault.jpg	f	62
rHvkwEUVCoc	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 04 | Key Concepts & Finding Candidate Keys 03 | Gate 2024 | CS & IT	https://i.ytimg.com/vi/rHvkwEUVCoc/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAF4_89l7T5iiSrZMvk8pUzJ-BQUg	t	3
RI0k_ZcC24Q	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 25 | Foreign Key Concept | CS & IT | GATE 2024	https://i.ytimg.com/vi/RI0k_ZcC24Q/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBSw6xtJBy6RYJeJ9QeDwg7FqlNdQ	f	24
rl4KN883OAA	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	4e. Linear Combination of Linearly Independent Vectors is Unique| Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/rl4KN883OAA/hqdefault.jpg	t	14
rToV1Ejldqg	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L43 | Joint Probability Mass Function | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/rToV1Ejldqg/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBGgKehkRuovZjHR9eqQaJt1prk9A	f	42
RVDDgjgNPM4	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L40 | Exponential Distribution | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/RVDDgjgNPM4/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBQCMMvh4Qn1vLHY6mToJrzcR3KLg	f	39
S0TldEyAq5Q	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 2: Basis, Span, Dimensionality of Vector Space, and Subspaces | Formal Definitions | LA	https://i.ytimg.com/vi/S0TldEyAq5Q/hqdefault.jpg	t	43
s4V2sN3nduI	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 13: Introduction to Singular Value Decomposition (Part-1) |GO Classes Linear Algebra GATE DA	https://i.ytimg.com/vi/s4V2sN3nduI/hqdefault.jpg	f	55
s7mChzx0fd0	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L27 | Cumulative Distribution Function | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/s7mChzx0fd0/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLC6pqHg9UpBQcLRFFdLooaL30wmXg	f	26
ScdqInkKPEs	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L2 | Axioms & Inclusion-Exclusion Principle | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/ScdqInkKPEs/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDrlREgi31u-UR0cLimYW4zwt_2Qw	t	1
Set9h1VLltE	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 9  30 Thirty Questions  on  Batch GD  Mini Batch GD  and SGD | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/Set9h1VLltE/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLBROdBcPaf0u9XRTK-pStWHmA3eQA	f	8
SjXKegwtJL4	PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Lecture 6  Multiple Linear Regression | Machine Learning | Linear Regression | Sachin Mittal	https://i.ytimg.com/vi/SjXKegwtJL4/hqdefault.jpg?sqp=-oaymwEjCNACELwBSFryq4qpAxUIARUAAAAAGAElAADIQj0AgKJDeAE=&rs=AOn4CLDlY4MQRxak41vVgteyLCG0NOn3aw	f	5
smsyVqG24so	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	10a.  Do We Have Any Relation Between Rank and Eigen Values of a Matrix ? | Linear Algebra | Sachin	https://i.ytimg.com/vi/smsyVqG24so/hqdefault.jpg	t	35
SQ3LaoKzapo	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L32 | MIT Binomial Random Variables Question | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/SQ3LaoKzapo/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAm-P61gkjBY9cH7a0fcNlihb5Inw	f	31
SrCuG0tSJqI	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L6 | Introduction to Total Probability | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/SrCuG0tSJqI/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLC2WR36TL9FHltTla2aXV2ZFY-Alg	t	5
SYxmyRFoKjY	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | IP Address | Casting | Subnet | Computer Science	https://i.ytimg.com/vi/SYxmyRFoKjY/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLAPHxmvT7_CgP0M9DnxPycwrpaeaQ	f	25
THiliFdlp1Q	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 4: Row Space and Left Null Space | Four Fundamental Subspaces | Linear Algebra|Sachin Mittal	https://i.ytimg.com/vi/THiliFdlp1Q/hqdefault.jpg	t	45
TkYLNY-vfS0	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 30 | File Org & Indexing | CS & IT | Gate 2024	https://i.ytimg.com/vi/TkYLNY-vfS0/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBZYeZWR0AsDPHbTQWLGqVNLSI50g	f	29
tsTV6gW39Us	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE Preparation | Computer Network | Reassembly, Implementation of Broadcasting | Lec 15	https://i.ytimg.com/vi/tsTV6gW39Us/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLDQ6jNeh2ORR2a24s8mwvNjT-t3Vg	f	11
u6jaCu-0UUg	PLgjejdknTfWNsAi8h_luPHWe8v5UH6P6w	Geometrical Meaning | Partial Derivative of Multivariate Functions | Machine Learning Uses | GATE DA	https://i.ytimg.com/vi/u6jaCu-0UUg/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCaCOPP0HfAv5i4MMankDpL2hxR5Q	f	0
UbfyQWvCUS8	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network | RARP, BOOTP and DHCP | Lec 15 | GATE 2026 CSE	https://i.ytimg.com/vi/UbfyQWvCUS8/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLA4eedAMs5F3jGWZcgm0W5nqiNzgQ	f	9
ubnAzIDhbkQ	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE | Computer Network | Ethernet, Switching, Circuit Switching, Packet Switching | Lec 12	https://i.ytimg.com/vi/ubnAzIDhbkQ/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLAnfD9K3YSTKwuaTQEqX9ASaIHDdQ	f	14
urCT8Z2LsT4	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	3b  Writing as Ax=b, Geometric Interpretation and Possible Solutions | Linear Algebra| Sachin Mittal	https://i.ytimg.com/vi/urCT8Z2LsT4/hqdefault.jpg	t	8
UV0mGz8m_vI	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 18 | Problem Due to Concurrent Execution | CS & IT | Gate 2024 Series YT	https://i.ytimg.com/vi/UV0mGz8m_vI/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLBWRSAlEeFLAqVG-IDPvaCXwYm7qA	f	17
UvfJuF_SaGs	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L28 | Introduction to Variance | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/UvfJuF_SaGs/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAc1kO2ZSV4r9tFXgQ5wN8WkCt5EA	f	27
UzJNd1gNNUE	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 11b. Type Of Matrices | Identity • Triangular matrix • Diagonal • Orthogonal • And Many More	https://i.ytimg.com/vi/UzJNd1gNNUE/hqdefault.jpg	t	41
veqdyEpmGSE	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 10:  Many Questions on Linear Transformation and Change of  Basis | GATE DA | Sachin Mittal	https://i.ytimg.com/vi/veqdyEpmGSE/hqdefault.jpg	t	51
vFECcW_uGFM	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 8c.  Questions on Solving for Eigenvalues and Eigenvectors | One Important Theorem | Sachin	https://i.ytimg.com/vi/vFECcW_uGFM/hqdefault.jpg	t	30
VyBh92ZaUvs	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 23 | ER Model Concept | CS & IT | GATE 2024 series YT	https://i.ytimg.com/vi/VyBh92ZaUvs/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDd-luYT6rhcKbS8am3kGY68qxWdA	f	22
w_r7vedjVZ4	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 6: Change of Basis | Changing the Basis From Any Arbitrary Basis to Another Basis | GATE DA	https://i.ytimg.com/vi/w_r7vedjVZ4/hqdefault.jpg	t	47
wdppN5QEWI4	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 03 | Key Concepts & Finding Candidate keys 02 | Gate 2024 | CS & IT	https://i.ytimg.com/vi/wdppN5QEWI4/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCgNhGKzrCafQJ4RcMpkVabpVwYtg	t	2
Wg62JTBGJbc	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE : Computer Network, Timeout Timer Algo - Basic & Jacobson, Silly Window | Lec 23	https://i.ytimg.com/vi/Wg62JTBGJbc/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLBY4S7Tr4iljZFw5q1GizgvLXEVhg	f	1
Wi-Ki4syjfU	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L19 | What Does Expectation really mean ? | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/Wi-Ki4syjfU/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCMvMZ-0iJSFn92FB-cSqX6mcLiXw	f	18
wNDUf1yt7sc	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 17: 30 Questions on Singular Value Decomposition | SVD | GATE DA | Linear Algebra Sachin Sir	https://i.ytimg.com/vi/wNDUf1yt7sc/hqdefault.jpg	f	59
X-GalTk_j08	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 14: Singular Value Decomposition (Part-2) | Singular Values as Eigen Values | GO Classes DA	https://i.ytimg.com/vi/X-GalTk_j08/hqdefault.jpg	f	56
xcHGp3oKPWE	PLgjejdknTfWNsAi8h_luPHWe8v5UH6P6w	Intermediate Mean Value Theorem | Rolle's theorem | Lagrange Mean Value Theorem | GATE CSE & DA	https://i.ytimg.com/vi/xcHGp3oKPWE/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLC1bgoLIbDwN08sR1nRQ2oViTGHcA	f	1
XgRrTFpoRfo	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 22: Introduction to Partition Matrix or Block Matrix | GATE DA  Linear Algebra Module-2	https://i.ytimg.com/vi/XgRrTFpoRfo/hqdefault.jpg	f	64
XJvg2lM0P5Y	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L47 | Problems on Continuous Distribution | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/XJvg2lM0P5Y/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDSnPsEExMCrdROSdg5yM4YErfJgw	f	47
XKOBL48GRXw	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 11a:  Summary So Far | Vector Spaces and Change of  Basis | GATE DA | Sachin Mittal	https://i.ytimg.com/vi/XKOBL48GRXw/hqdefault.jpg	f	52
xqAZuX9Qu1A	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	10e  Eigen Values of Powers of a Matrix such as Aᵏ,  Aᵏ + 2Aᵏ⁻¹, etc. | Linear Algebra | Sachin	https://i.ytimg.com/vi/xqAZuX9Qu1A/hqdefault.jpg	t	39
xqL6WQQDe-A	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 14 | Normal Form- 4 | CS & IT | Gate 2024 series YT	https://i.ytimg.com/vi/xqL6WQQDe-A/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDjOODcjAZ29Nfe0GK6x47pmiKsSw	t	13
XtILzrugzOE	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L45 | Total Expectation  | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/XtILzrugzOE/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLC4sKZbMiY4rj3YmySwunU3N9KBNg	f	44
xyEPXolV7Wo	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 33 | File Org & Indexing - 04 | CS & IT | Gate 2024	https://i.ytimg.com/vi/xyEPXolV7Wo/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDOw_pqfQ7CB_OYZY5HEvEDzf8q5g	f	32
y3Fgpkjnxl0	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	6b. Number Of  Solutions of Ax=b Based on Rank (A) and Rank (A|b) |  Linear Algebra | Sachin Mittal	https://i.ytimg.com/vi/y3Fgpkjnxl0/hqdefault.jpg	t	22
Yf9RVP0faLo	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	DBMS 07 | Membership set & Equality between FD Sets | Gate 2024 series YT | CS & IT	https://i.ytimg.com/vi/Yf9RVP0faLo/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLAbw_qA79XylwUIUlcYyGyYS5G16A	t	6
yFgJUb7fzfs	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L8 | Bayes Theorem & GATE PYQ's | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/yFgJUb7fzfs/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLB1fTGiCMq_4UwDodFQg9cqKgB8ow	f	7
YiUSlT9GvOA	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L16 | Intro to Discrete Random Variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/YiUSlT9GvOA/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDHXxpq_Ic3sY4FIz_LCbkjHM_TsA	f	15
ykKRZmrLAh0	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	4b.  GATE 2016 Question | Linear Algebra | GATE CS Preparation | GO Classes | Sachin Mittal	https://i.ytimg.com/vi/ykKRZmrLAh0/hqdefault.jpg	t	11
yQ2FqfsEQug	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	5a.  Echelon Form and Pivot Columns | Linear Algebra | Sachin Mittal | GO Classes	https://i.ytimg.com/vi/yQ2FqfsEQug/hqdefault.jpg	t	16
YuA-gFw7ifw	PLgjejdknTfWNZIBANmQkxVgZjynu_31Wk	ML Marathons: Lecture 4 | Contours and Gradient Descent | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/YuA-gFw7ifw/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDYwx2n2Gd32tiY1hKjsO8dPHkm-g	f	3
ywXv9xslqsQ	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L36 | Intro to Continuous Random variables | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/ywXv9xslqsQ/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLCEmaOZJVsGBLdAZDfLs-Ks3evKew	f	35
yyc0981SEn0	PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System 16 | Serializable Schedule(Conflict & View ) - 1 | CS & IT | Gate 2024	https://i.ytimg.com/vi/yyc0981SEn0/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLD8ueWLmO5QkKQ4pK_bIP2eEsuiEQ	f	15
Z5yXrvouuc8	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 CSE | Computer Network | How All Layers Work - Session Layer, Presentation Layer | Lec 11	https://i.ytimg.com/vi/Z5yXrvouuc8/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLANVZ_Cvn354lrQ44b1hRjDT5_FEg	f	15
znYkv-rsi5M	PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Lecture 9:  Linear Transformation w.r.t Arbitrary Basis| GATE DA | Sachin Mittal | GO Classes LA	https://i.ytimg.com/vi/znYkv-rsi5M/hqdefault.jpg	t	50
zSpUUQvJKQk	PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Network : 09 | ISO - OSI, Physical Layer, Data Link Layer | GATE CS	https://i.ytimg.com/vi/zSpUUQvJKQk/hqdefault.jpg?sqp=-oaymwEcCNACELwBSFXyq4qpAw4IARUAAIhCGAFwAcABBg==&rs=AOn4CLBTEeWnDU8A27HSXb9guETohVq22w	f	17
zztmcl2V64k	PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS: L49 | Covariance Matrix & Correlation | Sachin Mittal | Ex Amazon	https://i.ytimg.com/vi/zztmcl2V64k/hqdefault.jpg?sqp=-oaymwEbCKgBEF5IVfKriqkDDggBFQAAiEIYAXABwAEG&rs=AOn4CLDGHqDCiohVZnOv062T2hV41KuD8A	f	49
\.


--
-- Data for Name: playlists; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.playlists (id, title, url, thumbnail, subject_id, created_at) FROM stdin;
PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	GATE 2026 Preparation | Computer Science And Engineering ( CSE )	https://www.youtube.com/playlist?list=PL3eEXnCBViH8LJ2xH1T5Wlu1S4Lhl1GBv	https://i.ytimg.com/vi/KzIuA1sYtvM/hqdefault.jpg?sqp=-oaymwEXCNACELwBSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDokJzIP0IgLcs1foIlJd50yp_r-A	General	2025-11-20 20:20:24
PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	Probability for GATE DA/CS  – Complete Lecture Series	https://www.youtube.com/playlist?list=PLgjejdknTfWMQ-IofDV-3jwQkoVNTOLch	https://i.ytimg.com/vi/eTEEmAo7xuU/hqdefault.jpg?sqp=-oaymwEXCNACELwBSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLAwPvSZa8FFHaeVEQep2SObsappKg	General	2025-11-20 19:56:07
PLgjejdknTfWNsAi8h_luPHWe8v5UH6P6w	Calculus	https://www.youtube.com/playlist?list=PLgjejdknTfWNsAi8h_luPHWe8v5UH6P6w	https://i.ytimg.com/vi/u6jaCu-0UUg/hqdefault.jpg?sqp=-oaymwEXCNACELwBSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLBi9eQhvIW6vwaj5Kdflcrm2hDUrg	General	2025-11-20 19:28:14
PLgjejdknTfWNZIBANmQkxVgZjynu_31Wk	GATE DA Marathons, Summary & GATE PYQs | GO Classes	https://www.youtube.com/playlist?list=PLgjejdknTfWNZIBANmQkxVgZjynu_31Wk	https://i.ytimg.com/vi/JfMyZE55V7w/hqdefault.jpg?sqp=-oaymwEXCNACELwBSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDapHaRr7VkgYUet2RgzjAd8Ce-sQ	General	2025-11-20 19:56:54
PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	Machine Learning Algorithms	https://www.youtube.com/playlist?list=PLgjejdknTfWOpznWK1HvqfPusMGCdj2Cu	https://i.ytimg.com/vi/L12gcqyhiq0/hqdefault.jpg?sqp=-oaymwEXCNACELwBSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLD99PBxhE3MhYnmWzBQ1PV_b0dEJQ	General	2025-11-20 12:58:30
PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	Linear Algebra for GATE DA | Complete Course	https://youtube.com/playlist?list=PLgjejdknTfWP9cYIHjxBRRdtGcUBLmCQC	https://i.ytimg.com/vi/DrCeIbpfuzE/hqdefault.jpg	General	2025-11-20 20:25:46
PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	Database Management System | CS & IT | GATE 2024	https://www.youtube.com/playlist?list=PLPvaSRcEQh4kfVIyezAQu9Mvj5FBk_OEN	https://i.ytimg.com/vi/3KWIQXWYIcM/hqdefault.jpg?sqp=-oaymwEXCNACELwBSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLBGmqIYngpwpAadSCgEA-tOXOaELA	General	2025-11-20 20:04:42
\.


--
-- Data for Name: resources; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.resources (id, title, type, url, subject_id, category, created_at) FROM stdin;
1	GATE Resources Drive (Main Folder)	LINK	https://drive.google.com/drive/folders/1DO8sptWNE4_oQi9JjTI6lzi4RLb7cIgp?usp=drive_link	\N	Cloud Drive	2026-03-18 00:05:26.298384
2	Books and Notes	LINK	https://drive.google.com/drive/folders/1DO8sptWNE4_oQi9JjTI6lzi4RLb7cIgp?usp=drive_link	\N	Books	2026-03-18 00:05:26.299755
3	Question Paper Bank	LINK	https://drive.google.com/drive/folders/1DO8sptWNE4_oQi9JjTI6lzi4RLb7cIgp?usp=drive_link	\N	PYQ	2026-03-18 00:05:26.300658
4	CS 2026 Syllabus	PDF	https://drive.google.com/drive/folders/1DO8sptWNE4_oQi9JjTI6lzi4RLb7cIgp?usp=drive_link	\N	Syllabus	2026-03-18 00:05:26.301732
5	DA 2026 Syllabus	PDF	https://drive.google.com/drive/folders/1DO8sptWNE4_oQi9JjTI6lzi4RLb7cIgp?usp=drive_link	\N	Syllabus	2026-03-18 00:05:26.302803
\.


--
-- Data for Name: study_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.study_sessions (id, start_time, end_time, duration, mode, session_label, notes, created_at) FROM stdin;
4	2025-11-22 11:00:00	2025-11-22 12:00:00	3600	manual		DBMS lecture 2	2026-03-18 00:05:26.304364
5	2025-11-22 11:42:15	2025-11-22 12:03:34	1279	focus		Stopwatch Session	2026-03-18 00:05:26.306119
6	2025-11-22 12:08:37	2025-11-22 12:09:50	73	focus	DBMS L3	Session Stopped	2026-03-18 00:05:26.307365
7	2025-11-23 15:24:02	2025-11-23 15:44:18	1216	focus		Stopwatch Session	2026-03-18 00:05:26.308727
8	2025-11-24 11:49:03	2025-11-24 12:14:03	1500	focus		Timer Completed	2026-03-18 00:05:26.309984
9	2025-11-24 11:20:00	2025-11-24 12:00:00	2400	manual		DBMS	2026-03-18 00:05:26.311055
10	2025-11-24 20:00:45	2025-11-24 20:29:51	1746	focus	Making Notes On DBMS	Stopwatch Session	2026-03-18 00:05:26.312063
11	2025-11-26 11:42:19	2025-11-26 12:03:48	1289	focus	DBMS L7 Completed - With questions and Notes	Stopwatch Session	2026-03-18 00:05:26.313287
13	2025-11-26 11:00:00	2025-11-26 12:00:00	3600	manual		DBMS 8	2026-03-18 00:05:26.31436
14	2026-03-02 05:36:29	2026-03-02 05:42:16	347	focus		Stopwatch Session	2026-03-18 00:05:26.315643
15	2026-03-02 11:48:55	2026-03-02 11:54:44	349	focus	Probability L8 Bayes Theorem Theory	Stopwatch Session	2026-03-18 00:05:26.316752
16	2026-03-02 14:35:25	2026-03-02 15:22:14	2809	focus	Probability L8 Bayes theorem Theory revision and Questions.	Stopwatch Session	2026-03-18 00:05:26.317704
17	2026-03-02 19:14:55	2026-03-02 19:43:11	1696	focus		Stopwatch Session	2026-03-18 00:05:26.318689
18	2026-03-03 10:21:53	2026-03-03 11:06:05	2652	focus		Stopwatch Session	2026-03-18 00:05:26.31983
19	2026-03-03 11:06:07	2026-03-03 11:11:07	300	short		Timer Completed	2026-03-18 00:05:26.32141
20	2026-03-03 11:06:07	2026-03-03 11:11:07	300	short		Timer Completed	2026-03-18 00:05:26.322913
21	2026-03-03 11:47:42	2026-03-03 12:12:42	1500	focus	Probability L10 Conditionally Independent Event	Probability L10 Conditionally Independent Event (Completed)	2026-03-18 00:05:26.323955
26	2026-03-03 12:18:53	2026-03-03 12:43:53	1500	focus	L11 Properties of independence	L11 Properties of independence (Completed)	2026-03-18 00:05:26.325429
28	2026-03-03 12:45:41	2026-03-03 12:50:41	300	short	L11 Properties of independence	L11 Properties of independence (Completed)	2026-03-18 00:05:26.326773
\.


--
-- Data for Name: subjects; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subjects (id, course_id, name, weightage) FROM stdin;
1	1	Engineering Mathematics	13-15 Marks
2	1	Digital Logic	5-6 Marks
3	1	Computer Organization and Architecture	8-10 Marks
4	1	Programming and Data Structures	10-12 Marks
5	1	Algorithms	10-12 Marks
6	1	Theory of Computation	8-10 Marks
7	1	Compiler Design	4-6 Marks
8	1	Operating Systems	8-10 Marks
9	1	Databases	8-10 Marks
10	1	Computer Networks	8-10 Marks
11	1	General Aptitude	15 Marks
12	2	Probability and Statistics	High
13	2	Linear Algebra	High
14	2	Calculus and Optimization	Medium
15	2	Programming, Data Structures and Algorithms	High
16	2	Database Management and Warehousing	Medium
17	2	Machine Learning	High
18	2	Artificial Intelligence	Medium
19	2	General Aptitude	15 Marks
\.


--
-- Data for Name: syllabus_progress; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.syllabus_progress (topic_id, is_completed, updated_at) FROM stdin;
1-Discrete Mathematics: Propositional and first order logic	f	2026-01-12 11:55:51
1-Monoids, Groups	f	2026-01-12 11:55:52
1-Sets, relations, functions, partial orders and lattices	f	2026-01-12 11:55:52
DA1-Probability axioms, Sample space, events	t	2026-03-01 23:27:37
DA2-Eigenvalues and eigenvectors, determinant, rank, nullity	t	2025-11-21 13:56:48
DA2-Matrices: projection, orthogonal, idempotent, partition	t	2025-11-21 13:56:45
DA2-Projections, LU decomposition, Singular value decomposition (SVD)	f	2025-11-24 11:45:02
DA2-Quadratic forms	t	2025-11-21 13:56:55
DA2-Systems of linear equations and solutions, Gaussian elimination	t	2025-11-21 13:56:51
DA2-Vector space, subspaces, linear dependence/independence	t	2026-03-01 23:27:42
DA5-ER-model, relational model: relational algebra, tuple calculus, SQL	t	2025-11-24 11:44:57
DA5-Integrity constraints, normal form	t	2026-03-01 23:27:47
\.


--
-- Data for Name: todos; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.todos (id, text, is_done, created_at) FROM stdin;
4	Complete DBMS playlist till 4th lecture	t	2025-11-21 14:46:45
6	Probability Lectures	f	2026-03-02 06:03:12
5	Apply for NITI Ayog Internship	t	2026-03-02 06:02:48
\.


--
-- Data for Name: topic_pyq_progress; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.topic_pyq_progress (id, topic_name, year, is_solved, updated_at) FROM stdin;
1	Calculus: Limits, continuity and differentiability	2025	f	2026-03-18 00:05:26.373829
2	Programming in C	2025	f	2026-03-18 00:05:26.375672
3	Programming in C	2024	f	2026-03-18 00:05:26.376719
4	Discrete Mathematics: Propositional and first order logic	2025	f	2026-03-18 00:05:26.377859
5	Discrete Mathematics: Propositional and first order logic	2024	f	2026-03-18 00:05:26.379136
6	Discrete Mathematics: Propositional and first order logic	2023	f	2026-03-18 00:05:26.380542
\.


--
-- Data for Name: topics; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.topics (id, subject_id, name, status) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, username, target_exam) FROM stdin;
\.


--
-- Name: courses courses_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_code_key UNIQUE (code);


--
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- Name: library_paths library_paths_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.library_paths
    ADD CONSTRAINT library_paths_pkey PRIMARY KEY (id);


--
-- Name: paper_progress paper_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_progress
    ADD CONSTRAINT paper_progress_pkey PRIMARY KEY (id);


--
-- Name: paper_progress paper_progress_year_stream_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paper_progress
    ADD CONSTRAINT paper_progress_year_stream_key UNIQUE (year, stream);


--
-- Name: playlist_videos playlist_videos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.playlist_videos
    ADD CONSTRAINT playlist_videos_pkey PRIMARY KEY (id);


--
-- Name: playlists playlists_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.playlists
    ADD CONSTRAINT playlists_pkey PRIMARY KEY (id);


--
-- Name: resources resources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resources
    ADD CONSTRAINT resources_pkey PRIMARY KEY (id);


--
-- Name: study_sessions study_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.study_sessions
    ADD CONSTRAINT study_sessions_pkey PRIMARY KEY (id);


--
-- Name: subjects subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_pkey PRIMARY KEY (id);


--
-- Name: syllabus_progress syllabus_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.syllabus_progress
    ADD CONSTRAINT syllabus_progress_pkey PRIMARY KEY (topic_id);


--
-- Name: todos todos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.todos
    ADD CONSTRAINT todos_pkey PRIMARY KEY (id);


--
-- Name: topic_pyq_progress topic_pyq_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.topic_pyq_progress
    ADD CONSTRAINT topic_pyq_progress_pkey PRIMARY KEY (id);


--
-- Name: topic_pyq_progress topic_pyq_progress_topic_name_year_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.topic_pyq_progress
    ADD CONSTRAINT topic_pyq_progress_topic_name_year_key UNIQUE (topic_name, year);


--
-- Name: topics topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.topics
    ADD CONSTRAINT topics_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: playlist_videos playlist_videos_playlist_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.playlist_videos
    ADD CONSTRAINT playlist_videos_playlist_id_fkey FOREIGN KEY (playlist_id) REFERENCES public.playlists(id) ON DELETE CASCADE;


--
-- Name: subjects subjects_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE SET NULL;


--
-- Name: topics topics_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.topics
    ADD CONSTRAINT topics_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES public.subjects(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict MoCGcFxYOodloqo25Cm4uzJhhApjudKYUa9RhEXdwbEvypiv0oJViSDauNk1o4T

