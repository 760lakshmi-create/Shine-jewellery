import 'dotenv/config';
import mongoose from 'mongoose';
import { products as sourceProducts } from '../src/data/products';

const sellerEmail = process.argv[2]?.trim().toLowerCase();
if (!sellerEmail) {
  throw new Error('Pass the seller email: npm run seed:products -- rani@gmail.com');
}
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Add it to the environment.');
}

const productSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, sparse: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', default: null },
    active: { type: Boolean, default: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    largeImage: String,
    galleryImages: { type: [String], default: [] },
    metalType: { type: String, default: '' },
    purity: { type: String, default: '' },
    goldWeightGrams: { type: Number, min: 0 },
    makingCharges: { type: Number, min: 0 },
    hallmarkingNumber: { type: String, default: '' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    details: [String],
  },
  { timestamps: true, strict: false },
);

const sellerSchema = new mongoose.Schema(
  {
    email: { type: String, lowercase: true, trim: true },
    catalog: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    inventory: [{ product: mongoose.Schema.Types.ObjectId, sku: String, quantity: Number, updatedAt: Date }],
    totalActiveListings: Number,
    realTimeStockLevels: Number,
  },
  { strict: false },
);

const Product = mongoose.model('Product', productSchema);
const Seller = mongoose.model('Seller', sellerSchema);

function cloneData(value: Record<string, unknown>) {
  const copy = { ...value };
  delete copy._id;
  delete copy.__v;
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy;
}

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  const seller = await Seller.findOne({ email: sellerEmail });
  if (!seller) throw new Error(`No seller account found for ${sellerEmail}.`);

  const existingProducts = await Product.find().lean();
  const sourceById = new Map(sourceProducts.map((product) => [String(product.id), product]));
  const allProducts = new Map<string, Record<string, unknown>>();

  for (const product of existingProducts) {
    const value = product as unknown as Record<string, unknown>;
    const key = String(value._id);
    allProducts.set(key, value);
    if (value.id != null) sourceById.delete(String(value.id));
  }
  for (const product of sourceById.values()) {
    allProducts.set(`source:${product.id}`, product as unknown as Record<string, unknown>);
  }

  const sellerId = seller._id;
  let added = 0;
  let copied = 0;

  for (const original of allProducts.values()) {
    const originalOwner = original.seller ? String(original.seller) : '';
    let product: InstanceType<typeof Product> | null = null;

    if (!originalOwner || originalOwner === String(sellerId)) {
      const originalId = original.id == null ? undefined : String(original.id);
      if (originalId) {
        product = await Product.findOneAndUpdate(
          { id: originalId },
          { $set: { ...cloneData(original), seller: sellerId, active: original.active !== false } },
          { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
        );
      } else if (original._id) {
        product = await Product.findOneAndUpdate(
          { _id: original._id },
          { $set: { seller: sellerId } },
          { new: true },
        );
      } else {
        product = await Product.create({ ...cloneData(original), seller: sellerId, active: true });
      }
    } else {
      const baseId = String(original.id || original._id || 'product');
      const copyId = `${baseId}-seller-${String(sellerId)}`;
      product = await Product.findOneAndUpdate(
        { id: copyId },
        { $set: { ...cloneData(original), id: copyId, seller: sellerId, active: original.active !== false } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
      copied += 1;
    }

    if (!product) continue;
    await Seller.updateOne({ _id: sellerId }, { $addToSet: { catalog: product._id } });
    const inventoryUpdate = await Seller.updateOne(
      { _id: sellerId, 'inventory.product': product._id },
      { $set: { 'inventory.$.sku': String(product.id || ''), 'inventory.$.quantity': product.stock || 0, 'inventory.$.updatedAt': new Date() } },
    );
    if (!inventoryUpdate.matchedCount) {
      await Seller.updateOne(
        { _id: sellerId },
        { $push: { inventory: { product: product._id, sku: String(product.id || ''), quantity: product.stock || 0, updatedAt: new Date() } } },
      );
    }
    added += 1;
  }

  const sellerProducts = await Product.find({ seller: sellerId, active: { $ne: false } }).select('stock').lean();
  await Seller.updateOne(
    { _id: sellerId },
    { $set: { totalActiveListings: sellerProducts.length, realTimeStockLevels: sellerProducts.reduce((sum, product) => sum + (product.stock || 0), 0) } },
  );
  console.log(`Added ${added} products to ${sellerEmail}; copied ${copied} products owned by other sellers.`);
}

main()
  .catch((error) => {
    console.error(`Could not add products to ${sellerEmail}: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
