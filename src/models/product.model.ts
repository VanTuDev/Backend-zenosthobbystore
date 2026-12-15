import { Schema, model, Types } from "mongoose";
import { applyJsonTransform } from "./plugin";

export type StockStatus = "in_stock" | "pre_order" | "sold_out" | "coming_soon";
export type ProductType = "in_stock" | "pre_order";

export interface ProductSpec {
  label: string;
  value: string;
}

export type ProductVideoProvider = "tiktok" | "youtube";

export interface ProductVideo {
  url: string;
  /** Fetched via the provider's oEmbed API when the admin adds the link — see POST /products/resolve-video. */
  thumbnail: string;
  provider: ProductVideoProvider;
}

export interface ProductVariant {
  manufacturer?: string;
  /** e.g. "Đỏ - Size M" — free-text, no separate color/size axes. */
  name: string;
  price: number;
  stockCount: number;
  incomingStockCount?: number;
  /** Own Cloudinary URL — shown in the gallery's main viewer when this variant is selected. */
  image: string;
}

export interface ProductDoc {
  manufacturerReviews?: { manufacturer: string; review: string }[];
  name: string;
  slug: string;
  brand: string;
  universe: string;
  scale: string;
  productType: ProductType;
  price: number;
  compareAtPrice?: number | null;
  sellingPrice?: number | null;
  originalPrice?: number | null;
  promoPrice?: number | null;
  costPrice?: number | null;
  stockStatus: StockStatus;
  stockCount: number;
  badges: string[];
  rating: number;
  reviewCount: number;
  favoriteCount: number;
  description: string;
  highlights: string[];
  specs: ProductSpec[];
  images: string[]; // no upload pipeline yet — plain URL strings
  heroImage: string;
  /** TikTok/YouTube clips for the product gallery's video row — link-out only, never embedded/hosted. */
  videos: ProductVideo[];
  /** 1–100 variants. Product price and stock are derived summaries of this array. */
  variants: ProductVariant[];
  categoryId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const specSchema = new Schema<ProductSpec>({ label: String, value: String }, { _id: false });

const videoSchema = new Schema<ProductVideo>(
  {
    url: { type: String, required: true },
    thumbnail: { type: String, default: "" },
    provider: { type: String, enum: ["tiktok", "youtube"], required: true },
  },
  { _id: false },
);

const variantSchema = new Schema<ProductVariant>(
  {
    manufacturer: { type: String, default: "", trim: true, maxlength: 120 },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    stockCount: { type: Number, default: 0, min: 0 },
    incomingStockCount: { type: Number, default: 0, min: 0 },
    image: { type: String, default: "" },
  },
  { _id: false },
);

const productSchema = new Schema<ProductDoc>(
  {
    manufacturerReviews: { type: [new Schema({ manufacturer: { type: String, required: true, trim: true, maxlength: 120 }, review: { type: String, default: "", maxlength: 2000 } }, { _id: false })], default: [] },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    brand: { type: String, default: "" },
    universe: { type: String, default: "" },
    scale: { type: String, default: "" },
    productType: { type: String, enum: ["in_stock", "pre_order"], default: "in_stock" },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, default: null },
    sellingPrice: { type: Number, default: null },
    originalPrice: { type: Number, default: null },
    promoPrice: { type: Number, default: null },
    costPrice: { type: Number, default: null },
    stockStatus: {
      type: String,
      enum: ["in_stock", "pre_order", "sold_out", "coming_soon"],
      default: "in_stock",
    },
    stockCount: { type: Number, default: 0, min: 0 },
    badges: { type: [String], default: [] },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    favoriteCount: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "" },
    highlights: { type: [String], default: [] },
    specs: { type: [specSchema], default: [] },
    images: { type: [String], default: [] },
    heroImage: { type: String, default: "" },
    videos: { type: [videoSchema], default: [] },
    variants: {
      type: [variantSchema],
      default: [],
      validate: {
        validator: (v: unknown[]) => v.length >= 1 && v.length <= 100,
        message: "Mỗi sản phẩm phải có từ 1 đến 100 biến thể.",
      },
    },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", default: null },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", brand: "text", universe: "text" });

applyJsonTransform(productSchema);

export const Product = model<ProductDoc>("Product", productSchema);
