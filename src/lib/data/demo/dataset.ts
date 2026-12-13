// GENERATED from the same source as supabase/seed.sql — do not edit by hand.
// Local mirror of the demo seed, used only while Supabase is not configured (see lib/data/source.ts).
/* eslint-disable */
import type { BrandRow, FeatureRow, HomepageSettings, ModelRow, SocialContentRow, VehicleFeatureRow, VehicleImageRow, VehicleVideoRow, WilayaRow } from '@/types/database'
import type { DemoVehicle } from './types'

type NoTs<T> = Omit<T, 'created_at' | 'updated_at'>

export const DEMO_BRANDS: NoTs<Omit<BrandRow, 'logo_url' | 'is_active'>>[] = [
 {
  "id": "00000000-0000-4000-a000-000000000001",
  "name": "Renault",
  "slug": "renault",
  "origin": "europe",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-a000-000000000002",
  "name": "Dacia",
  "slug": "dacia",
  "origin": "europe",
  "sort_order": 10
 },
 {
  "id": "00000000-0000-4000-a000-000000000003",
  "name": "Peugeot",
  "slug": "peugeot",
  "origin": "europe",
  "sort_order": 20
 },
 {
  "id": "00000000-0000-4000-a000-000000000004",
  "name": "Citroën",
  "slug": "citroen",
  "origin": "europe",
  "sort_order": 30
 },
 {
  "id": "00000000-0000-4000-a000-000000000005",
  "name": "Volkswagen",
  "slug": "volkswagen",
  "origin": "europe",
  "sort_order": 40
 },
 {
  "id": "00000000-0000-4000-a000-000000000006",
  "name": "Seat",
  "slug": "seat",
  "origin": "europe",
  "sort_order": 50
 },
 {
  "id": "00000000-0000-4000-a000-000000000007",
  "name": "Skoda",
  "slug": "skoda",
  "origin": "europe",
  "sort_order": 60
 },
 {
  "id": "00000000-0000-4000-a000-000000000008",
  "name": "Fiat",
  "slug": "fiat",
  "origin": "europe",
  "sort_order": 70
 },
 {
  "id": "00000000-0000-4000-a000-000000000009",
  "name": "Toyota",
  "slug": "toyota",
  "origin": "asia",
  "sort_order": 80
 },
 {
  "id": "00000000-0000-4000-a000-000000000010",
  "name": "Hyundai",
  "slug": "hyundai",
  "origin": "asia",
  "sort_order": 90
 },
 {
  "id": "00000000-0000-4000-a000-000000000011",
  "name": "Kia",
  "slug": "kia",
  "origin": "asia",
  "sort_order": 100
 },
 {
  "id": "00000000-0000-4000-a000-000000000012",
  "name": "Suzuki",
  "slug": "suzuki",
  "origin": "asia",
  "sort_order": 110
 },
 {
  "id": "00000000-0000-4000-a000-000000000013",
  "name": "Nissan",
  "slug": "nissan",
  "origin": "asia",
  "sort_order": 120
 },
 {
  "id": "00000000-0000-4000-a000-000000000014",
  "name": "Chery",
  "slug": "chery",
  "origin": "asia",
  "sort_order": 130
 },
 {
  "id": "00000000-0000-4000-a000-000000000015",
  "name": "Geely",
  "slug": "geely",
  "origin": "asia",
  "sort_order": 140
 },
 {
  "id": "00000000-0000-4000-a000-000000000016",
  "name": "MG",
  "slug": "mg",
  "origin": "asia",
  "sort_order": 150
 },
 {
  "id": "00000000-0000-4000-a000-000000000017",
  "name": "BYD",
  "slug": "byd",
  "origin": "asia",
  "sort_order": 160
 },
 {
  "id": "00000000-0000-4000-a000-000000000018",
  "name": "Jetour",
  "slug": "jetour",
  "origin": "asia",
  "sort_order": 170
 },
 {
  "id": "00000000-0000-4000-a000-000000000019",
  "name": "Haval",
  "slug": "haval",
  "origin": "asia",
  "sort_order": 180
 },
 {
  "id": "00000000-0000-4000-a000-000000000020",
  "name": "Ford",
  "slug": "ford",
  "origin": "america",
  "sort_order": 190
 },
 {
  "id": "00000000-0000-4000-a000-000000000021",
  "name": "Jeep",
  "slug": "jeep",
  "origin": "america",
  "sort_order": 200
 },
 {
  "id": "00000000-0000-4000-a000-000000000022",
  "name": "Chevrolet",
  "slug": "chevrolet",
  "origin": "america",
  "sort_order": 210
 },
 {
  "id": "00000000-0000-4000-a000-000000000023",
  "name": "Mercedes-Benz",
  "slug": "mercedes-benz",
  "origin": "europe",
  "sort_order": 220
 },
 {
  "id": "00000000-0000-4000-a000-000000000024",
  "name": "BMW",
  "slug": "bmw",
  "origin": "europe",
  "sort_order": 230
 },
 {
  "id": "00000000-0000-4000-a000-000000000025",
  "name": "Audi",
  "slug": "audi",
  "origin": "europe",
  "sort_order": 240
 }
]

export const DEMO_MODELS: NoTs<Omit<ModelRow, 'is_active'>>[] = [
 {
  "id": "00000000-0000-4000-b000-000000000001",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Clio",
  "slug": "clio",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000002",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Symbol",
  "slug": "symbol",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000003",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Megane",
  "slug": "megane",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000004",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Captur",
  "slug": "captur",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000005",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Austral",
  "slug": "austral",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000006",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Kangoo",
  "slug": "kangoo",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000007",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "name": "Master",
  "slug": "master",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000008",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "name": "Logan",
  "slug": "logan",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000009",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "name": "Sandero",
  "slug": "sandero",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000010",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "name": "Sandero Stepway",
  "slug": "sandero-stepway",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000011",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "name": "Duster",
  "slug": "duster",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000012",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "name": "Jogger",
  "slug": "jogger",
  "body_type": "monospace"
 },
 {
  "id": "00000000-0000-4000-b000-000000000013",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "name": "Dokker",
  "slug": "dokker",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000014",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "208",
  "slug": "208",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000015",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "2008",
  "slug": "2008",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000016",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "301",
  "slug": "301",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000017",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "308",
  "slug": "308",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000018",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "3008",
  "slug": "3008",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000019",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "5008",
  "slug": "5008",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000020",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "Partner",
  "slug": "partner",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000021",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "name": "Landtrek",
  "slug": "landtrek",
  "body_type": "pickup"
 },
 {
  "id": "00000000-0000-4000-b000-000000000022",
  "brand_id": "00000000-0000-4000-a000-000000000004",
  "name": "C3",
  "slug": "c3",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000023",
  "brand_id": "00000000-0000-4000-a000-000000000004",
  "name": "C3 Aircross",
  "slug": "c3-aircross",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000024",
  "brand_id": "00000000-0000-4000-a000-000000000004",
  "name": "C4",
  "slug": "c4",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000025",
  "brand_id": "00000000-0000-4000-a000-000000000004",
  "name": "C-Elysée",
  "slug": "c-elysee",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000026",
  "brand_id": "00000000-0000-4000-a000-000000000004",
  "name": "C5 Aircross",
  "slug": "c5-aircross",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000027",
  "brand_id": "00000000-0000-4000-a000-000000000004",
  "name": "Berlingo",
  "slug": "berlingo",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000028",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Polo",
  "slug": "polo",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000029",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Golf",
  "slug": "golf",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000030",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Jetta",
  "slug": "jetta",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000031",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Passat",
  "slug": "passat",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000032",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "T-Roc",
  "slug": "t-roc",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000033",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Tiguan",
  "slug": "tiguan",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000034",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Touareg",
  "slug": "touareg",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000035",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Caddy",
  "slug": "caddy",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000036",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "name": "Amarok",
  "slug": "amarok",
  "body_type": "pickup"
 },
 {
  "id": "00000000-0000-4000-b000-000000000037",
  "brand_id": "00000000-0000-4000-a000-000000000006",
  "name": "Ibiza",
  "slug": "ibiza",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000038",
  "brand_id": "00000000-0000-4000-a000-000000000006",
  "name": "Leon",
  "slug": "leon",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000039",
  "brand_id": "00000000-0000-4000-a000-000000000006",
  "name": "Arona",
  "slug": "arona",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000040",
  "brand_id": "00000000-0000-4000-a000-000000000006",
  "name": "Ateca",
  "slug": "ateca",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000041",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "name": "Fabia",
  "slug": "fabia",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000042",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "name": "Scala",
  "slug": "scala",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000043",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "name": "Octavia",
  "slug": "octavia",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000044",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "name": "Kamiq",
  "slug": "kamiq",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000045",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "name": "Karoq",
  "slug": "karoq",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000046",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "name": "Kodiaq",
  "slug": "kodiaq",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000047",
  "brand_id": "00000000-0000-4000-a000-000000000008",
  "name": "500",
  "slug": "500",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000048",
  "brand_id": "00000000-0000-4000-a000-000000000008",
  "name": "Tipo",
  "slug": "tipo",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000049",
  "brand_id": "00000000-0000-4000-a000-000000000008",
  "name": "Doblo",
  "slug": "doblo",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000050",
  "brand_id": "00000000-0000-4000-a000-000000000008",
  "name": "Fiorino",
  "slug": "fiorino",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000051",
  "brand_id": "00000000-0000-4000-a000-000000000008",
  "name": "Scudo",
  "slug": "scudo",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000052",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "Yaris",
  "slug": "yaris",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000053",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "Corolla",
  "slug": "corolla",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000054",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "C-HR",
  "slug": "c-hr",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000055",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "RAV4",
  "slug": "rav4",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000056",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "Land Cruiser Prado",
  "slug": "land-cruiser-prado",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000057",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "Hilux",
  "slug": "hilux",
  "body_type": "pickup"
 },
 {
  "id": "00000000-0000-4000-b000-000000000058",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "name": "Hiace",
  "slug": "hiace",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000059",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "i10",
  "slug": "i10",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000060",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "i20",
  "slug": "i20",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000061",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "Accent",
  "slug": "accent",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000062",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "Elantra",
  "slug": "elantra",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000063",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "Creta",
  "slug": "creta",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000064",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "Tucson",
  "slug": "tucson",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000065",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "name": "Santa Fe",
  "slug": "santa-fe",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000066",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "name": "Picanto",
  "slug": "picanto",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000067",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "name": "Rio",
  "slug": "rio",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000068",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "name": "Cerato",
  "slug": "cerato",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000069",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "name": "Seltos",
  "slug": "seltos",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000070",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "name": "Sportage",
  "slug": "sportage",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000071",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "name": "Sorento",
  "slug": "sorento",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000072",
  "brand_id": "00000000-0000-4000-a000-000000000012",
  "name": "Alto",
  "slug": "alto",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000073",
  "brand_id": "00000000-0000-4000-a000-000000000012",
  "name": "Celerio",
  "slug": "celerio",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000074",
  "brand_id": "00000000-0000-4000-a000-000000000012",
  "name": "Swift",
  "slug": "swift",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000075",
  "brand_id": "00000000-0000-4000-a000-000000000012",
  "name": "Dzire",
  "slug": "dzire",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000076",
  "brand_id": "00000000-0000-4000-a000-000000000012",
  "name": "Vitara",
  "slug": "vitara",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000077",
  "brand_id": "00000000-0000-4000-a000-000000000012",
  "name": "Jimny",
  "slug": "jimny",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000078",
  "brand_id": "00000000-0000-4000-a000-000000000013",
  "name": "Micra",
  "slug": "micra",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000079",
  "brand_id": "00000000-0000-4000-a000-000000000013",
  "name": "Sunny",
  "slug": "sunny",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000080",
  "brand_id": "00000000-0000-4000-a000-000000000013",
  "name": "Juke",
  "slug": "juke",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000081",
  "brand_id": "00000000-0000-4000-a000-000000000013",
  "name": "Qashqai",
  "slug": "qashqai",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000082",
  "brand_id": "00000000-0000-4000-a000-000000000013",
  "name": "X-Trail",
  "slug": "x-trail",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000083",
  "brand_id": "00000000-0000-4000-a000-000000000013",
  "name": "Navara",
  "slug": "navara",
  "body_type": "pickup"
 },
 {
  "id": "00000000-0000-4000-b000-000000000084",
  "brand_id": "00000000-0000-4000-a000-000000000014",
  "name": "Arrizo 5",
  "slug": "arrizo-5",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000085",
  "brand_id": "00000000-0000-4000-a000-000000000014",
  "name": "Tiggo 2 Pro",
  "slug": "tiggo-2-pro",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000086",
  "brand_id": "00000000-0000-4000-a000-000000000014",
  "name": "Tiggo 4 Pro",
  "slug": "tiggo-4-pro",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000087",
  "brand_id": "00000000-0000-4000-a000-000000000014",
  "name": "Tiggo 7 Pro",
  "slug": "tiggo-7-pro",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000088",
  "brand_id": "00000000-0000-4000-a000-000000000014",
  "name": "Tiggo 8 Pro",
  "slug": "tiggo-8-pro",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000089",
  "brand_id": "00000000-0000-4000-a000-000000000015",
  "name": "Emgrand",
  "slug": "emgrand",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000090",
  "brand_id": "00000000-0000-4000-a000-000000000015",
  "name": "Coolray",
  "slug": "coolray",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000091",
  "brand_id": "00000000-0000-4000-a000-000000000015",
  "name": "Atlas",
  "slug": "atlas",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000092",
  "brand_id": "00000000-0000-4000-a000-000000000015",
  "name": "Tugella",
  "slug": "tugella",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000093",
  "brand_id": "00000000-0000-4000-a000-000000000016",
  "name": "MG3",
  "slug": "mg3",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000094",
  "brand_id": "00000000-0000-4000-a000-000000000016",
  "name": "MG5",
  "slug": "mg5",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000095",
  "brand_id": "00000000-0000-4000-a000-000000000016",
  "name": "ZS",
  "slug": "zs",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000096",
  "brand_id": "00000000-0000-4000-a000-000000000016",
  "name": "HS",
  "slug": "hs",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000097",
  "brand_id": "00000000-0000-4000-a000-000000000016",
  "name": "RX5",
  "slug": "rx5",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000098",
  "brand_id": "00000000-0000-4000-a000-000000000017",
  "name": "Dolphin",
  "slug": "dolphin",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000099",
  "brand_id": "00000000-0000-4000-a000-000000000017",
  "name": "Seal",
  "slug": "seal",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000100",
  "brand_id": "00000000-0000-4000-a000-000000000017",
  "name": "Han",
  "slug": "han",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000101",
  "brand_id": "00000000-0000-4000-a000-000000000017",
  "name": "Atto 3",
  "slug": "atto-3",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000102",
  "brand_id": "00000000-0000-4000-a000-000000000017",
  "name": "Song Plus",
  "slug": "song-plus",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000103",
  "brand_id": "00000000-0000-4000-a000-000000000018",
  "name": "Dashing",
  "slug": "dashing",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000104",
  "brand_id": "00000000-0000-4000-a000-000000000018",
  "name": "X70",
  "slug": "x70",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000105",
  "brand_id": "00000000-0000-4000-a000-000000000018",
  "name": "T2",
  "slug": "t2",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000106",
  "brand_id": "00000000-0000-4000-a000-000000000019",
  "name": "Jolion",
  "slug": "jolion",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000107",
  "brand_id": "00000000-0000-4000-a000-000000000019",
  "name": "H6",
  "slug": "h6",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000108",
  "brand_id": "00000000-0000-4000-a000-000000000019",
  "name": "H9",
  "slug": "h9",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000109",
  "brand_id": "00000000-0000-4000-a000-000000000020",
  "name": "Fiesta",
  "slug": "fiesta",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000110",
  "brand_id": "00000000-0000-4000-a000-000000000020",
  "name": "Focus",
  "slug": "focus",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000111",
  "brand_id": "00000000-0000-4000-a000-000000000020",
  "name": "Kuga",
  "slug": "kuga",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000112",
  "brand_id": "00000000-0000-4000-a000-000000000020",
  "name": "Ranger",
  "slug": "ranger",
  "body_type": "pickup"
 },
 {
  "id": "00000000-0000-4000-b000-000000000113",
  "brand_id": "00000000-0000-4000-a000-000000000020",
  "name": "Transit",
  "slug": "transit",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000114",
  "brand_id": "00000000-0000-4000-a000-000000000021",
  "name": "Renegade",
  "slug": "renegade",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000115",
  "brand_id": "00000000-0000-4000-a000-000000000021",
  "name": "Compass",
  "slug": "compass",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000116",
  "brand_id": "00000000-0000-4000-a000-000000000021",
  "name": "Grand Cherokee",
  "slug": "grand-cherokee",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000117",
  "brand_id": "00000000-0000-4000-a000-000000000021",
  "name": "Wrangler",
  "slug": "wrangler",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000118",
  "brand_id": "00000000-0000-4000-a000-000000000022",
  "name": "Spark",
  "slug": "spark",
  "body_type": "citadine"
 },
 {
  "id": "00000000-0000-4000-b000-000000000119",
  "brand_id": "00000000-0000-4000-a000-000000000022",
  "name": "Aveo",
  "slug": "aveo",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000120",
  "brand_id": "00000000-0000-4000-a000-000000000022",
  "name": "Cruze",
  "slug": "cruze",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000121",
  "brand_id": "00000000-0000-4000-a000-000000000022",
  "name": "Captiva",
  "slug": "captiva",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000122",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "Classe A",
  "slug": "classe-a",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000123",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "Classe C",
  "slug": "classe-c",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000124",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "Classe E",
  "slug": "classe-e",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000125",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "GLA",
  "slug": "gla",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000126",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "GLC",
  "slug": "glc",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000127",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "GLE",
  "slug": "gle",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000128",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "Vito",
  "slug": "vito",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000129",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "name": "Sprinter",
  "slug": "sprinter",
  "body_type": "utilitaire"
 },
 {
  "id": "00000000-0000-4000-b000-000000000130",
  "brand_id": "00000000-0000-4000-a000-000000000024",
  "name": "Série 1",
  "slug": "serie-1",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000131",
  "brand_id": "00000000-0000-4000-a000-000000000024",
  "name": "Série 3",
  "slug": "serie-3",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000132",
  "brand_id": "00000000-0000-4000-a000-000000000024",
  "name": "Série 5",
  "slug": "serie-5",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000133",
  "brand_id": "00000000-0000-4000-a000-000000000024",
  "name": "X1",
  "slug": "x1",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000134",
  "brand_id": "00000000-0000-4000-a000-000000000024",
  "name": "X3",
  "slug": "x3",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000135",
  "brand_id": "00000000-0000-4000-a000-000000000024",
  "name": "X5",
  "slug": "x5",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000136",
  "brand_id": "00000000-0000-4000-a000-000000000025",
  "name": "A3",
  "slug": "a3",
  "body_type": "compacte"
 },
 {
  "id": "00000000-0000-4000-b000-000000000137",
  "brand_id": "00000000-0000-4000-a000-000000000025",
  "name": "A4",
  "slug": "a4",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000138",
  "brand_id": "00000000-0000-4000-a000-000000000025",
  "name": "A6",
  "slug": "a6",
  "body_type": "berline"
 },
 {
  "id": "00000000-0000-4000-b000-000000000139",
  "brand_id": "00000000-0000-4000-a000-000000000025",
  "name": "Q3",
  "slug": "q3",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000140",
  "brand_id": "00000000-0000-4000-a000-000000000025",
  "name": "Q5",
  "slug": "q5",
  "body_type": "suv"
 },
 {
  "id": "00000000-0000-4000-b000-000000000141",
  "brand_id": "00000000-0000-4000-a000-000000000025",
  "name": "Q7",
  "slug": "q7",
  "body_type": "suv"
 }
]

export const DEMO_FEATURES: NoTs<FeatureRow>[] = [
 {
  "id": "00000000-0000-4000-c000-000000000001",
  "key": "abs",
  "category": "safety",
  "label_fr": "ABS",
  "label_ar": "نظام منع انغلاق المكابح ABS",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-c000-000000000002",
  "key": "esp",
  "category": "safety",
  "label_fr": "Contrôle de stabilité (ESP)",
  "label_ar": "نظام التحكم في الثبات ESP",
  "sort_order": 10
 },
 {
  "id": "00000000-0000-4000-c000-000000000003",
  "key": "airbags_front",
  "category": "safety",
  "label_fr": "Airbags frontaux",
  "label_ar": "وسائد هوائية أمامية",
  "sort_order": 20
 },
 {
  "id": "00000000-0000-4000-c000-000000000004",
  "key": "airbags_side",
  "category": "safety",
  "label_fr": "Airbags latéraux",
  "label_ar": "وسائد هوائية جانبية",
  "sort_order": 30
 },
 {
  "id": "00000000-0000-4000-c000-000000000005",
  "key": "airbags_curtain",
  "category": "safety",
  "label_fr": "Airbags rideaux",
  "label_ar": "وسائد هوائية ستائرية",
  "sort_order": 40
 },
 {
  "id": "00000000-0000-4000-c000-000000000006",
  "key": "isofix",
  "category": "safety",
  "label_fr": "Fixations ISOFIX",
  "label_ar": "مثبتات مقاعد الأطفال ISOFIX",
  "sort_order": 50
 },
 {
  "id": "00000000-0000-4000-c000-000000000007",
  "key": "hill_start_assist",
  "category": "safety",
  "label_fr": "Aide au démarrage en côte",
  "label_ar": "مساعد الانطلاق على المنحدرات",
  "sort_order": 60
 },
 {
  "id": "00000000-0000-4000-c000-000000000008",
  "key": "aeb",
  "category": "safety",
  "label_fr": "Freinage d’urgence automatique",
  "label_ar": "الكبح التلقائي في حالات الطوارئ",
  "sort_order": 70
 },
 {
  "id": "00000000-0000-4000-c000-000000000009",
  "key": "lane_assist",
  "category": "safety",
  "label_fr": "Aide au maintien de voie",
  "label_ar": "مساعد البقاء في المسار",
  "sort_order": 80
 },
 {
  "id": "00000000-0000-4000-c000-000000000010",
  "key": "blind_spot",
  "category": "safety",
  "label_fr": "Surveillance des angles morts",
  "label_ar": "مراقبة النقاط العمياء",
  "sort_order": 90
 },
 {
  "id": "00000000-0000-4000-c000-000000000011",
  "key": "tpms",
  "category": "safety",
  "label_fr": "Surveillance de la pression des pneus",
  "label_ar": "مراقبة ضغط الإطارات",
  "sort_order": 100
 },
 {
  "id": "00000000-0000-4000-c000-000000000012",
  "key": "rear_camera",
  "category": "safety",
  "label_fr": "Caméra de recul",
  "label_ar": "كاميرا الرجوع للخلف",
  "sort_order": 110
 },
 {
  "id": "00000000-0000-4000-c000-000000000013",
  "key": "parking_sensors_rear",
  "category": "safety",
  "label_fr": "Radar de recul",
  "label_ar": "حساسات ركن خلفية",
  "sort_order": 120
 },
 {
  "id": "00000000-0000-4000-c000-000000000014",
  "key": "parking_sensors_front",
  "category": "safety",
  "label_fr": "Radar avant",
  "label_ar": "حساسات ركن أمامية",
  "sort_order": 130
 },
 {
  "id": "00000000-0000-4000-c000-000000000015",
  "key": "camera_360",
  "category": "safety",
  "label_fr": "Caméra 360°",
  "label_ar": "كاميرا 360 درجة",
  "sort_order": 140
 },
 {
  "id": "00000000-0000-4000-c000-000000000016",
  "key": "ac_manual",
  "category": "comfort",
  "label_fr": "Climatisation manuelle",
  "label_ar": "مكيف هواء يدوي",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-c000-000000000017",
  "key": "climate_auto",
  "category": "comfort",
  "label_fr": "Climatisation automatique",
  "label_ar": "مكيف هواء أوتوماتيكي",
  "sort_order": 10
 },
 {
  "id": "00000000-0000-4000-c000-000000000018",
  "key": "climate_dual",
  "category": "comfort",
  "label_fr": "Climatisation bizone",
  "label_ar": "مكيف هواء ثنائي المنطقة",
  "sort_order": 20
 },
 {
  "id": "00000000-0000-4000-c000-000000000019",
  "key": "cruise_control",
  "category": "comfort",
  "label_fr": "Régulateur de vitesse",
  "label_ar": "مثبت السرعة",
  "sort_order": 30
 },
 {
  "id": "00000000-0000-4000-c000-000000000020",
  "key": "adaptive_cruise",
  "category": "comfort",
  "label_fr": "Régulateur adaptatif",
  "label_ar": "مثبت السرعة التكيفي",
  "sort_order": 40
 },
 {
  "id": "00000000-0000-4000-c000-000000000021",
  "key": "keyless",
  "category": "comfort",
  "label_fr": "Accès sans clé",
  "label_ar": "دخول بدون مفتاح",
  "sort_order": 50
 },
 {
  "id": "00000000-0000-4000-c000-000000000022",
  "key": "push_start",
  "category": "comfort",
  "label_fr": "Démarrage sans clé",
  "label_ar": "تشغيل بزر",
  "sort_order": 60
 },
 {
  "id": "00000000-0000-4000-c000-000000000023",
  "key": "power_windows",
  "category": "comfort",
  "label_fr": "Vitres électriques",
  "label_ar": "نوافذ كهربائية",
  "sort_order": 70
 },
 {
  "id": "00000000-0000-4000-c000-000000000024",
  "key": "electric_mirrors",
  "category": "comfort",
  "label_fr": "Rétroviseurs électriques",
  "label_ar": "مرايا كهربائية",
  "sort_order": 80
 },
 {
  "id": "00000000-0000-4000-c000-000000000025",
  "key": "heated_seats",
  "category": "comfort",
  "label_fr": "Sièges chauffants",
  "label_ar": "مقاعد مدفأة",
  "sort_order": 90
 },
 {
  "id": "00000000-0000-4000-c000-000000000026",
  "key": "leather_seats",
  "category": "comfort",
  "label_fr": "Sellerie cuir",
  "label_ar": "مقاعد جلدية",
  "sort_order": 100
 },
 {
  "id": "00000000-0000-4000-c000-000000000027",
  "key": "electric_seats",
  "category": "comfort",
  "label_fr": "Sièges électriques",
  "label_ar": "مقاعد كهربائية",
  "sort_order": 110
 },
 {
  "id": "00000000-0000-4000-c000-000000000028",
  "key": "sunroof",
  "category": "comfort",
  "label_fr": "Toit ouvrant",
  "label_ar": "فتحة سقف",
  "sort_order": 120
 },
 {
  "id": "00000000-0000-4000-c000-000000000029",
  "key": "panoramic_roof",
  "category": "comfort",
  "label_fr": "Toit panoramique",
  "label_ar": "سقف بانورامي",
  "sort_order": 130
 },
 {
  "id": "00000000-0000-4000-c000-000000000030",
  "key": "rain_sensor",
  "category": "comfort",
  "label_fr": "Capteur de pluie",
  "label_ar": "حساس المطر",
  "sort_order": 140
 },
 {
  "id": "00000000-0000-4000-c000-000000000031",
  "key": "auto_headlights",
  "category": "comfort",
  "label_fr": "Allumage automatique des feux",
  "label_ar": "تشغيل تلقائي للأضواء",
  "sort_order": 150
 },
 {
  "id": "00000000-0000-4000-c000-000000000032",
  "key": "electric_tailgate",
  "category": "comfort",
  "label_fr": "Hayon électrique",
  "label_ar": "باب خلفي كهربائي",
  "sort_order": 160
 },
 {
  "id": "00000000-0000-4000-c000-000000000033",
  "key": "touchscreen",
  "category": "multimedia",
  "label_fr": "Écran tactile",
  "label_ar": "شاشة لمس",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-c000-000000000034",
  "key": "apple_carplay",
  "category": "multimedia",
  "label_fr": "Apple CarPlay",
  "label_ar": "Apple CarPlay",
  "sort_order": 10
 },
 {
  "id": "00000000-0000-4000-c000-000000000035",
  "key": "android_auto",
  "category": "multimedia",
  "label_fr": "Android Auto",
  "label_ar": "Android Auto",
  "sort_order": 20
 },
 {
  "id": "00000000-0000-4000-c000-000000000036",
  "key": "bluetooth",
  "category": "multimedia",
  "label_fr": "Bluetooth",
  "label_ar": "بلوتوث",
  "sort_order": 30
 },
 {
  "id": "00000000-0000-4000-c000-000000000037",
  "key": "usb",
  "category": "multimedia",
  "label_fr": "Prises USB",
  "label_ar": "منافذ USB",
  "sort_order": 40
 },
 {
  "id": "00000000-0000-4000-c000-000000000038",
  "key": "gps",
  "category": "multimedia",
  "label_fr": "Navigation GPS",
  "label_ar": "نظام ملاحة GPS",
  "sort_order": 50
 },
 {
  "id": "00000000-0000-4000-c000-000000000039",
  "key": "digital_cluster",
  "category": "multimedia",
  "label_fr": "Combiné d’instruments numérique",
  "label_ar": "لوحة عدادات رقمية",
  "sort_order": 60
 },
 {
  "id": "00000000-0000-4000-c000-000000000040",
  "key": "premium_audio",
  "category": "multimedia",
  "label_fr": "Système audio premium",
  "label_ar": "نظام صوتي فاخر",
  "sort_order": 70
 },
 {
  "id": "00000000-0000-4000-c000-000000000041",
  "key": "wireless_charging",
  "category": "multimedia",
  "label_fr": "Recharge sans fil",
  "label_ar": "شحن لاسلكي",
  "sort_order": 80
 },
 {
  "id": "00000000-0000-4000-c000-000000000042",
  "key": "alloy_wheels",
  "category": "exterior",
  "label_fr": "Jantes alliage",
  "label_ar": "جنوط ألمنيوم",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-c000-000000000043",
  "key": "led_headlights",
  "category": "exterior",
  "label_fr": "Phares LED",
  "label_ar": "مصابيح أمامية LED",
  "sort_order": 10
 },
 {
  "id": "00000000-0000-4000-c000-000000000044",
  "key": "fog_lights",
  "category": "exterior",
  "label_fr": "Antibrouillards",
  "label_ar": "أضواء الضباب",
  "sort_order": 20
 },
 {
  "id": "00000000-0000-4000-c000-000000000045",
  "key": "roof_rails",
  "category": "exterior",
  "label_fr": "Barres de toit",
  "label_ar": "قضبان السقف",
  "sort_order": 30
 },
 {
  "id": "00000000-0000-4000-c000-000000000046",
  "key": "tinted_windows",
  "category": "exterior",
  "label_fr": "Vitres teintées",
  "label_ar": "زجاج داكن",
  "sort_order": 40
 },
 {
  "id": "00000000-0000-4000-c000-000000000047",
  "key": "tow_hook",
  "category": "exterior",
  "label_fr": "Attelage",
  "label_ar": "خطاف السحب",
  "sort_order": 50
 },
 {
  "id": "00000000-0000-4000-c000-000000000048",
  "key": "metallic_paint",
  "category": "exterior",
  "label_fr": "Peinture métallisée",
  "label_ar": "طلاء معدني",
  "sort_order": 60
 }
]

export const DEMO_VEHICLES: DemoVehicle[] = [
 {
  "id": "00000000-0000-4000-d000-000000000001",
  "reference": "AA13-0001",
  "slug": "renault-clio-evolution-1-5-dci-2023-aa13-0001",
  "brand_id": "00000000-0000-4000-a000-000000000001",
  "model_id": "00000000-0000-4000-b000-000000000001",
  "version": "Evolution 1.5 dCi",
  "year": 2023,
  "condition": "used",
  "mileage_km": 32000,
  "fuel": "diesel",
  "transmission": "manuelle",
  "body_type": "citadine",
  "power_hp": 100,
  "engine": "1.5 dCi",
  "color_ext": "Gris titanium",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "local",
  "first_hand": true,
  "wilaya_code": null,
  "price_dzd": 3250000,
  "price_type": "negotiable",
  "status": "available",
  "is_featured": false,
  "description_fr": "Clio 5 diesel, première main, entretien suivi. Sobre et pratique en ville comme sur route.",
  "description_ar": "كليو 5 ديزل، اليد الأولى، صيانة منتظمة. اقتصادية وعملية في المدينة وعلى الطريق.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 12960,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000002",
  "reference": "AA13-0002",
  "slug": "dacia-sandero-stepway-confort-1-0-tce-2025-aa13-0002",
  "brand_id": "00000000-0000-4000-a000-000000000002",
  "model_id": "00000000-0000-4000-b000-000000000010",
  "version": "Confort 1.0 TCe",
  "year": 2025,
  "condition": "new",
  "mileage_km": 0,
  "fuel": "essence",
  "transmission": "manuelle",
  "body_type": "citadine",
  "power_hp": 90,
  "engine": "1.0 TCe",
  "color_ext": "Orange arizona",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "local",
  "first_hand": null,
  "wilaya_code": null,
  "price_dzd": 3450000,
  "price_type": "fixed",
  "status": "available",
  "is_featured": false,
  "description_fr": "Sandero Stepway neuve, garde au sol relevée et barres de toit. Disponible immédiatement.",
  "description_ar": "ساندرو ستيبواي جديدة، خلوص أرضي مرتفع وقضبان سقف. متوفرة فورًا.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   }
  ],
  "published_minutes_ago": 11880,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000003",
  "reference": "AA13-0003",
  "slug": "peugeot-208-allure-1-2-puretech-eat8-2022-aa13-0003",
  "brand_id": "00000000-0000-4000-a000-000000000003",
  "model_id": "00000000-0000-4000-b000-000000000014",
  "version": "Allure 1.2 PureTech EAT8",
  "year": 2022,
  "condition": "used",
  "mileage_km": 41000,
  "fuel": "essence",
  "transmission": "automatique",
  "body_type": "citadine",
  "power_hp": 130,
  "engine": "1.2 PureTech",
  "color_ext": "Blanc nacré",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "import",
  "first_hand": true,
  "wilaya_code": null,
  "price_dzd": 3690000,
  "price_type": "negotiable",
  "status": "available",
  "is_featured": false,
  "description_fr": "208 Allure boîte automatique EAT8, i-Cockpit 3D, état soigné.",
  "description_ar": "208 ألور بعلبة أوتوماتيكية EAT8، لوحة i-Cockpit ثلاثية الأبعاد، حالة ممتازة.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 10800,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000004",
  "reference": "AA13-0004",
  "slug": "volkswagen-golf-life-2-0-tdi-dsg-2021-aa13-0004",
  "brand_id": "00000000-0000-4000-a000-000000000005",
  "model_id": "00000000-0000-4000-b000-000000000029",
  "version": "Life 2.0 TDI DSG",
  "year": 2021,
  "condition": "used",
  "mileage_km": 58000,
  "fuel": "diesel",
  "transmission": "automatique",
  "body_type": "compacte",
  "power_hp": 115,
  "engine": "2.0 TDI",
  "color_ext": "Gris lune",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "import",
  "first_hand": false,
  "wilaya_code": null,
  "price_dzd": 5400000,
  "price_type": "negotiable",
  "status": "reserved",
  "is_featured": false,
  "description_fr": "Golf 8 TDI DSG, Digital Cockpit, aides à la conduite complètes.",
  "description_ar": "غولف 8 TDI بعلبة DSG، لوحة عدادات رقمية ومساعدات قيادة كاملة.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 9720,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000005",
  "reference": "AA13-0005",
  "slug": "skoda-octavia-style-2-0-tdi-dsg-2022-aa13-0005",
  "brand_id": "00000000-0000-4000-a000-000000000007",
  "model_id": "00000000-0000-4000-b000-000000000043",
  "version": "Style 2.0 TDI DSG",
  "year": 2022,
  "condition": "used",
  "mileage_km": 47000,
  "fuel": "diesel",
  "transmission": "automatique",
  "body_type": "berline",
  "power_hp": 150,
  "engine": "2.0 TDI",
  "color_ext": "Noir magic",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "import",
  "first_hand": true,
  "wilaya_code": null,
  "price_dzd": 5850000,
  "price_type": "negotiable",
  "status": "available",
  "is_featured": false,
  "description_fr": "Octavia Style, grand coffre, finition haute. Idéale pour la famille et les longs trajets.",
  "description_ar": "أوكتافيا ستايل، صندوق واسع وتجهيز عالٍ. مثالية للعائلة والرحلات الطويلة.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 8640,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000006",
  "reference": "AA13-0006",
  "slug": "fiat-tipo-city-life-1-6-2025-aa13-0006",
  "brand_id": "00000000-0000-4000-a000-000000000008",
  "model_id": "00000000-0000-4000-b000-000000000048",
  "version": "City Life 1.6",
  "year": 2025,
  "condition": "new",
  "mileage_km": 0,
  "fuel": "essence",
  "transmission": "manuelle",
  "body_type": "berline",
  "power_hp": 110,
  "engine": "1.6 E.torQ",
  "color_ext": "Blanc gelato",
  "color_int": null,
  "doors": 4,
  "seats": 5,
  "origin": "local",
  "first_hand": null,
  "wilaya_code": null,
  "price_dzd": 3380000,
  "price_type": "fixed",
  "status": "available",
  "is_featured": false,
  "description_fr": "Tipo berline neuve, coffre de 520 litres. Disponible en stock.",
  "description_ar": "تيبو سيدان جديدة، صندوق سعة 520 لترًا. متوفرة في المخزون.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   }
  ],
  "published_minutes_ago": 7560,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000007",
  "reference": "AA13-0007",
  "slug": "toyota-corolla-dynamic-1-8-hybrid-2021-aa13-0007",
  "brand_id": "00000000-0000-4000-a000-000000000009",
  "model_id": "00000000-0000-4000-b000-000000000053",
  "version": "Dynamic 1.8 Hybrid",
  "year": 2021,
  "condition": "used",
  "mileage_km": 48000,
  "fuel": "hybride",
  "transmission": "automatique",
  "body_type": "berline",
  "power_hp": 122,
  "engine": "1.8 Hybrid",
  "color_ext": "Gris platine",
  "color_int": null,
  "doors": 4,
  "seats": 5,
  "origin": "import",
  "first_hand": true,
  "wilaya_code": null,
  "price_dzd": 5950000,
  "price_type": "negotiable",
  "status": "available",
  "is_featured": true,
  "description_fr": "Corolla hybride, consommation réduite en ville, historique d’entretien disponible.",
  "description_ar": "كورولا هجينة، استهلاك منخفض في المدينة، سجل الصيانة متوفر.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 6480,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000008",
  "reference": "AA13-0008",
  "slug": "hyundai-tucson-creative-1-6-crdi-dct-2022-aa13-0008",
  "brand_id": "00000000-0000-4000-a000-000000000010",
  "model_id": "00000000-0000-4000-b000-000000000064",
  "version": "Creative 1.6 CRDi DCT",
  "year": 2022,
  "condition": "used",
  "mileage_km": 39000,
  "fuel": "diesel",
  "transmission": "automatique",
  "body_type": "suv",
  "power_hp": 136,
  "engine": "1.6 CRDi",
  "color_ext": "Bleu intense",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "import",
  "first_hand": true,
  "wilaya_code": null,
  "price_dzd": 7850000,
  "price_type": "negotiable",
  "status": "available",
  "is_featured": true,
  "description_fr": "Tucson nouvelle génération, toit panoramique et boîte DCT. Très bien équipé.",
  "description_ar": "توسان الجيل الجديد، سقف بانورامي وعلبة DCT. تجهيز كامل.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 5400,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000009",
  "reference": "AA13-0009",
  "slug": "kia-picanto-active-1-2-2020-aa13-0009",
  "brand_id": "00000000-0000-4000-a000-000000000011",
  "model_id": "00000000-0000-4000-b000-000000000066",
  "version": "Active 1.2",
  "year": 2020,
  "condition": "used",
  "mileage_km": 61000,
  "fuel": "essence",
  "transmission": "manuelle",
  "body_type": "citadine",
  "power_hp": 84,
  "engine": "1.2 MPi",
  "color_ext": "Rouge",
  "color_int": null,
  "doors": 5,
  "seats": 4,
  "origin": "local",
  "first_hand": false,
  "wilaya_code": null,
  "price_dzd": 2350000,
  "price_type": "fixed",
  "status": "sold",
  "is_featured": false,
  "description_fr": "Picanto compacte et économique, parfaite pour la ville.",
  "description_ar": "بيكانتو صغيرة واقتصادية، مثالية للمدينة.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   },
   {
    "label_fr": "Essai routier",
    "label_ar": "تجربة على الطريق"
   },
   {
    "label_fr": "Concordance du kilométrage",
    "label_ar": "مطابقة عداد المسافات"
   }
  ],
  "published_minutes_ago": 4320,
  "sold_days_ago": 5,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000010",
  "reference": "AA13-0010",
  "slug": "chery-tiggo-7-pro-luxury-1-5-tgdi-cvt-2025-aa13-0010",
  "brand_id": "00000000-0000-4000-a000-000000000014",
  "model_id": "00000000-0000-4000-b000-000000000087",
  "version": "Luxury 1.5 TGDI CVT",
  "year": 2025,
  "condition": "new",
  "mileage_km": 0,
  "fuel": "essence",
  "transmission": "automatique",
  "body_type": "suv",
  "power_hp": 147,
  "engine": "1.5 TGDI",
  "color_ext": "Gris argent",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "local",
  "first_hand": null,
  "wilaya_code": null,
  "price_dzd": 4590000,
  "price_type": "fixed",
  "status": "available",
  "is_featured": false,
  "description_fr": "Tiggo 7 Pro neuf, caméra 360° et double écran. Garantie constructeur.",
  "description_ar": "تيغو 7 برو جديدة، كاميرا 360 درجة وشاشتان. ضمان المصنع.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   }
  ],
  "published_minutes_ago": 3240,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000011",
  "reference": "AA13-0011",
  "slug": "geely-coolray-sport-1-5-t-dct-2025-aa13-0011",
  "brand_id": "00000000-0000-4000-a000-000000000015",
  "model_id": "00000000-0000-4000-b000-000000000090",
  "version": "Sport 1.5 T DCT",
  "year": 2025,
  "condition": "new",
  "mileage_km": 0,
  "fuel": "essence",
  "transmission": "automatique",
  "body_type": "suv",
  "power_hp": 177,
  "engine": "1.5 T",
  "color_ext": "Blanc",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "local",
  "first_hand": null,
  "wilaya_code": null,
  "price_dzd": 4290000,
  "price_type": "fixed",
  "status": "available",
  "is_featured": false,
  "description_fr": "Coolray Sport neuf, moteur turbo 177 ch et boîte double embrayage.",
  "description_ar": "كولراي سبورت جديدة، محرك توربو 177 حصانًا وعلبة مزدوجة القابض.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   }
  ],
  "published_minutes_ago": 2160,
  "sold_days_ago": null,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-d000-000000000012",
  "reference": "AA13-0012",
  "slug": "mercedes-benz-glc-220-d-4matic-amg-line-2024-aa13-0012",
  "brand_id": "00000000-0000-4000-a000-000000000023",
  "model_id": "00000000-0000-4000-b000-000000000126",
  "version": "220 d 4MATIC AMG Line",
  "year": 2024,
  "condition": "new",
  "mileage_km": 0,
  "fuel": "diesel",
  "transmission": "automatique",
  "body_type": "suv",
  "power_hp": 197,
  "engine": "2.0 d",
  "color_ext": "Noir obsidienne",
  "color_int": null,
  "doors": 5,
  "seats": 5,
  "origin": "import",
  "first_hand": null,
  "wilaya_code": null,
  "price_dzd": null,
  "price_type": "on_request",
  "status": "available",
  "is_featured": true,
  "description_fr": "GLC 220 d AMG Line, transmission intégrale 4MATIC. Prix et disponibilité sur demande.",
  "description_ar": "GLC 220 d بتجهيز AMG Line ودفع رباعي 4MATIC. السعر والتوفر عند الطلب.",
  "inspection_points": [
   {
    "label_fr": "Contrôle visuel de la carrosserie",
    "label_ar": "فحص بصري للهيكل"
   },
   {
    "label_fr": "Niveaux et fuites moteur",
    "label_ar": "مستويات السوائل وتسربات المحرك"
   },
   {
    "label_fr": "Freins et pneumatiques",
    "label_ar": "المكابح والإطارات"
   }
  ],
  "published_minutes_ago": 1080,
  "sold_days_ago": null,
  "is_demo": true
 }
]

export const DEMO_IMAGES: NoTs<VehicleImageRow>[] = [
 {
  "id": "00000000-0000-4000-e000-000000000001",
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000002",
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000003",
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000004",
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000005",
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000006",
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000007",
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000008",
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000009",
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000010",
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000011",
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000012",
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000013",
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000014",
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000015",
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000016",
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000017",
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000018",
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000019",
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000020",
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000021",
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000022",
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000023",
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000024",
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000025",
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000026",
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000027",
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000028",
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000029",
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000030",
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000031",
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000032",
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000033",
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000034",
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000035",
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000036",
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000037",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000038",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000039",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000040",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000041",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000042",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000043",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000044",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000045",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000046",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000047",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000048",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000049",
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000050",
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000051",
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000052",
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000053",
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000054",
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000055",
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000056",
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000057",
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000058",
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000059",
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000060",
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000061",
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000062",
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000063",
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000064",
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000065",
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000066",
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 },
 {
  "id": "00000000-0000-4000-e000-000000000067",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "storage_path": "/demo/front.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 0,
  "is_cover": true,
  "alt_fr": "Photo démo — Vue avant trois-quarts",
  "alt_ar": "صورة تجريبية — منظر أمامي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000068",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "storage_path": "/demo/side.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 1,
  "is_cover": false,
  "alt_fr": "Photo démo — Profil",
  "alt_ar": "صورة تجريبية — منظر جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000069",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "storage_path": "/demo/rear.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 2,
  "is_cover": false,
  "alt_fr": "Photo démo — Vue arrière trois-quarts",
  "alt_ar": "صورة تجريبية — منظر خلفي جانبي"
 },
 {
  "id": "00000000-0000-4000-e000-000000000070",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "storage_path": "/demo/interior.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 3,
  "is_cover": false,
  "alt_fr": "Photo démo — Habitacle",
  "alt_ar": "صورة تجريبية — المقصورة الداخلية"
 },
 {
  "id": "00000000-0000-4000-e000-000000000071",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "storage_path": "/demo/dashboard.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 4,
  "is_cover": false,
  "alt_fr": "Photo démo — Poste de conduite",
  "alt_ar": "صورة تجريبية — لوحة القيادة"
 },
 {
  "id": "00000000-0000-4000-e000-000000000072",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "storage_path": "/demo/wheel.svg",
  "width": 1600,
  "height": 1200,
  "sort_order": 5,
  "is_cover": false,
  "alt_fr": "Photo démo — Jante",
  "alt_ar": "صورة تجريبية — الجنط"
 }
]

export const DEMO_VIDEOS: NoTs<VehicleVideoRow>[] = [
 {
  "id": "00000000-0000-4000-f000-000000000001",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "kind": "tiktok",
  "url": "https://www.tiktok.com/",
  "storage_path": null,
  "thumbnail_path": "/demo/video.svg",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-f000-000000000002",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "kind": "tiktok",
  "url": "https://www.tiktok.com/",
  "storage_path": null,
  "thumbnail_path": "/demo/video.svg",
  "sort_order": 0
 },
 {
  "id": "00000000-0000-4000-f000-000000000003",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "kind": "tiktok",
  "url": "https://www.tiktok.com/",
  "storage_path": null,
  "thumbnail_path": "/demo/video.svg",
  "sort_order": 0
 }
]

export const DEMO_VEHICLE_FEATURES: NoTs<VehicleFeatureRow>[] = [
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000016"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000019"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000023"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000036"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000037"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000001",
  "feature_id": "00000000-0000-4000-c000-000000000012"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000016"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000023"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000036"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000037"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000002",
  "feature_id": "00000000-0000-4000-c000-000000000045"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000017"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000019"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000022"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000039"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000003",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000009"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000017"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000020"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000039"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000004",
  "feature_id": "00000000-0000-4000-c000-000000000013"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000018"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000020"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000038"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000013"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000014"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000005",
  "feature_id": "00000000-0000-4000-c000-000000000032"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000016"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000023"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000024"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000036"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000037"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000006",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000008"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000009"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000017"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000020"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000022"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000012"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000008"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000009"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000010"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000018"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000020"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000022"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000025"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000029"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000012"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000038"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000039"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000041"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "feature_id": "00000000-0000-4000-c000-000000000032"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000016"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000023"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000036"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000009",
  "feature_id": "00000000-0000-4000-c000-000000000037"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000017"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000019"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000022"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000029"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000015"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000039"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000041"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000010",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000017"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000019"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000022"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000028"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000012"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000011",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000001"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000002"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000003"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000004"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000005"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000008"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000009"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000010"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000018"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000020"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000021"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000022"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000026"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000027"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000025"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000029"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000015"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000033"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000034"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000035"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000038"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000039"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000040"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000041"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000043"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000042"
 },
 {
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "feature_id": "00000000-0000-4000-c000-000000000032"
 }
]

export const DEMO_SOCIAL: NoTs<SocialContentRow>[] = [
 {
  "id": "00000000-0000-4000-f100-000000000001",
  "platform": "tiktok",
  "url": "https://www.tiktok.com/",
  "thumbnail_path": "/demo/video.svg",
  "title": "Vidéo démo — Hyundai Tucson",
  "vehicle_id": "00000000-0000-4000-d000-000000000008",
  "is_featured": true,
  "is_published": true,
  "sort_order": 1,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-f100-000000000002",
  "platform": "tiktok",
  "url": "https://www.tiktok.com/",
  "thumbnail_path": "/demo/video.svg",
  "title": "Vidéo démo — Toyota Corolla",
  "vehicle_id": "00000000-0000-4000-d000-000000000007",
  "is_featured": true,
  "is_published": true,
  "sort_order": 2,
  "is_demo": true
 },
 {
  "id": "00000000-0000-4000-f100-000000000003",
  "platform": "tiktok",
  "url": "https://www.tiktok.com/",
  "thumbnail_path": "/demo/video.svg",
  "title": "Vidéo démo — Mercedes-Benz GLC",
  "vehicle_id": "00000000-0000-4000-d000-000000000012",
  "is_featured": true,
  "is_published": true,
  "sort_order": 3,
  "is_demo": true
 }
]

/** site_settings.homepage as seeded (headline, why points, empty FAQ) */
export const DEMO_HOMEPAGE: HomepageSettings = {
 "hero_headline_fr": "Votre prochaine voiture est déjà chez nous.",
 "hero_headline_ar": "سيارتك القادمة موجودة لدينا بالفعل.",
 "why_points": [
  {
   "title_fr": "Stock vérifié",
   "title_ar": "مخزون تم فحصه",
   "body_fr": "Chaque véhicule publié appartient au showroom et a été inspecté par l’équipe.",
   "body_ar": "كل سيارة معروضة ملك للمعرض وقد فحصها فريقنا."
  },
  {
   "title_fr": "Prix transparent",
   "title_ar": "سعر واضح",
   "body_fr": "Prix affiché en DA et en millions, ferme ou négociable, sans surprise.",
   "body_ar": "السعر معروض بالدينار وبالملايين، ثابت أو قابل للتفاوض، دون مفاجآت."
  },
  {
   "title_fr": "Réponse rapide sur WhatsApp",
   "title_ar": "رد سريع عبر واتساب",
   "body_fr": "Un message suffit : la référence du véhicule est déjà dans la conversation.",
   "body_ar": "رسالة واحدة تكفي: مرجع السيارة مضمّن مسبقًا في المحادثة."
  },
  {
   "title_fr": "Essai sur demande",
   "title_ar": "تجربة قيادة عند الطلب",
   "body_fr": "Choisissez un jour et un créneau, nous confirmons le rendez-vous.",
   "body_ar": "اختر اليوم والفترة، ونؤكد لك الموعد."
  }
 ],
 "faq": []
}

export const DEMO_WILAYAS: NoTs<WilayaRow>[] = [
 {
  "code": "01",
  "name_fr": "Adrar",
  "name_ar": "أدرار"
 },
 {
  "code": "02",
  "name_fr": "Chlef",
  "name_ar": "الشلف"
 },
 {
  "code": "03",
  "name_fr": "Laghouat",
  "name_ar": "الأغواط"
 },
 {
  "code": "04",
  "name_fr": "Oum El Bouaghi",
  "name_ar": "أم البواقي"
 },
 {
  "code": "05",
  "name_fr": "Batna",
  "name_ar": "باتنة"
 },
 {
  "code": "06",
  "name_fr": "Béjaïa",
  "name_ar": "بجاية"
 },
 {
  "code": "07",
  "name_fr": "Biskra",
  "name_ar": "بسكرة"
 },
 {
  "code": "08",
  "name_fr": "Béchar",
  "name_ar": "بشار"
 },
 {
  "code": "09",
  "name_fr": "Blida",
  "name_ar": "البليدة"
 },
 {
  "code": "10",
  "name_fr": "Bouira",
  "name_ar": "البويرة"
 },
 {
  "code": "11",
  "name_fr": "Tamanrasset",
  "name_ar": "تمنراست"
 },
 {
  "code": "12",
  "name_fr": "Tébessa",
  "name_ar": "تبسة"
 },
 {
  "code": "13",
  "name_fr": "Tlemcen",
  "name_ar": "تلمسان"
 },
 {
  "code": "14",
  "name_fr": "Tiaret",
  "name_ar": "تيارت"
 },
 {
  "code": "15",
  "name_fr": "Tizi Ouzou",
  "name_ar": "تيزي وزو"
 },
 {
  "code": "16",
  "name_fr": "Alger",
  "name_ar": "الجزائر"
 },
 {
  "code": "17",
  "name_fr": "Djelfa",
  "name_ar": "الجلفة"
 },
 {
  "code": "18",
  "name_fr": "Jijel",
  "name_ar": "جيجل"
 },
 {
  "code": "19",
  "name_fr": "Sétif",
  "name_ar": "سطيف"
 },
 {
  "code": "20",
  "name_fr": "Saïda",
  "name_ar": "سعيدة"
 },
 {
  "code": "21",
  "name_fr": "Skikda",
  "name_ar": "سكيكدة"
 },
 {
  "code": "22",
  "name_fr": "Sidi Bel Abbès",
  "name_ar": "سيدي بلعباس"
 },
 {
  "code": "23",
  "name_fr": "Annaba",
  "name_ar": "عنابة"
 },
 {
  "code": "24",
  "name_fr": "Guelma",
  "name_ar": "قالمة"
 },
 {
  "code": "25",
  "name_fr": "Constantine",
  "name_ar": "قسنطينة"
 },
 {
  "code": "26",
  "name_fr": "Médéa",
  "name_ar": "المدية"
 },
 {
  "code": "27",
  "name_fr": "Mostaganem",
  "name_ar": "مستغانم"
 },
 {
  "code": "28",
  "name_fr": "M'Sila",
  "name_ar": "المسيلة"
 },
 {
  "code": "29",
  "name_fr": "Mascara",
  "name_ar": "معسكر"
 },
 {
  "code": "30",
  "name_fr": "Ouargla",
  "name_ar": "ورقلة"
 },
 {
  "code": "31",
  "name_fr": "Oran",
  "name_ar": "وهران"
 },
 {
  "code": "32",
  "name_fr": "El Bayadh",
  "name_ar": "البيض"
 },
 {
  "code": "33",
  "name_fr": "Illizi",
  "name_ar": "إليزي"
 },
 {
  "code": "34",
  "name_fr": "Bordj Bou Arréridj",
  "name_ar": "برج بوعريريج"
 },
 {
  "code": "35",
  "name_fr": "Boumerdès",
  "name_ar": "بومرداس"
 },
 {
  "code": "36",
  "name_fr": "El Tarf",
  "name_ar": "الطارف"
 },
 {
  "code": "37",
  "name_fr": "Tindouf",
  "name_ar": "تندوف"
 },
 {
  "code": "38",
  "name_fr": "Tissemsilt",
  "name_ar": "تيسمسيلت"
 },
 {
  "code": "39",
  "name_fr": "El Oued",
  "name_ar": "الوادي"
 },
 {
  "code": "40",
  "name_fr": "Khenchela",
  "name_ar": "خنشلة"
 },
 {
  "code": "41",
  "name_fr": "Souk Ahras",
  "name_ar": "سوق أهراس"
 },
 {
  "code": "42",
  "name_fr": "Tipaza",
  "name_ar": "تيبازة"
 },
 {
  "code": "43",
  "name_fr": "Mila",
  "name_ar": "ميلة"
 },
 {
  "code": "44",
  "name_fr": "Aïn Defla",
  "name_ar": "عين الدفلى"
 },
 {
  "code": "45",
  "name_fr": "Naâma",
  "name_ar": "النعامة"
 },
 {
  "code": "46",
  "name_fr": "Aïn Témouchent",
  "name_ar": "عين تموشنت"
 },
 {
  "code": "47",
  "name_fr": "Ghardaïa",
  "name_ar": "غرداية"
 },
 {
  "code": "48",
  "name_fr": "Relizane",
  "name_ar": "غليزان"
 },
 {
  "code": "49",
  "name_fr": "Timimoun",
  "name_ar": "تيميمون"
 },
 {
  "code": "50",
  "name_fr": "Bordj Badji Mokhtar",
  "name_ar": "برج باجي مختار"
 },
 {
  "code": "51",
  "name_fr": "Ouled Djellal",
  "name_ar": "أولاد جلال"
 },
 {
  "code": "52",
  "name_fr": "Béni Abbès",
  "name_ar": "بني عباس"
 },
 {
  "code": "53",
  "name_fr": "In Salah",
  "name_ar": "عين صالح"
 },
 {
  "code": "54",
  "name_fr": "In Guezzam",
  "name_ar": "عين قزام"
 },
 {
  "code": "55",
  "name_fr": "Touggourt",
  "name_ar": "تقرت"
 },
 {
  "code": "56",
  "name_fr": "Djanet",
  "name_ar": "جانت"
 },
 {
  "code": "57",
  "name_fr": "El M'Ghair",
  "name_ar": "المغير"
 },
 {
  "code": "58",
  "name_fr": "El Meniaa",
  "name_ar": "المنيعة"
 }
]
