import Product from "../Modules/Product.model.js";
import {
  createOne,
  getAll,
  getOne,
  updateOneWithSlug,
  deleteOne,
  createOneWithFile,
  updateOneWithFile,
} from "../Services/crud/crudFunctions.js";
import ProductCategory from "../Modules/ProductCategory.model.js";
import { getFullFilePath } from "../upload/upload.js";

// Custom create product function that handles file uploads
export const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, slug } = req.body;

    // Validate required fields
    if (!name || !price || !category) {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Name, price, and category are required",
        data: null,
      });
    }

    // Prepare product data
    const productData = {
      name,
      description,
      price: Number(price),
      category,
    };

    // Add slug if provided
    if (slug) {
      productData.slug = slug;
    }

    // Handle image upload if present
    if (req.file) {
      productData.image = {
        data: getFullFilePath(req, "products", "image"),
        contentType: req.file.mimetype,
        filename: req.file.originalname,
      };
    }

    // Handle videoTrailer data if present
    if (req.body.videoTrailerJSON) {
      try {
        if (
          req.body.videoTrailerJSON === "null" ||
          req.body.videoTrailerJSON === ""
        ) {
          productData.videoTrailer = null;
        } else {
          productData.videoTrailer = JSON.parse(req.body.videoTrailerJSON);
        }
      } catch (err) {
        console.error("Error parsing videoTrailerJSON:", err);
      }
    }

    // Create the product
    const product = await Product.create(productData);

    // Transform image object to path string in the response
    const transformedProduct = product.toObject ? product.toObject() : product;
    if (transformedProduct.image && transformedProduct.image.data) {
      transformedProduct.image = encodeURI(transformedProduct.image.data);
    }

    res.status(201).json({
      status: 201,
      success: true,
      message: "Product created successfully",
      data: transformedProduct,
    });
  } catch (error) {
    console.error("Error creating product:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        status: 409,
        success: false,
        message: "Duplicate entry. This product already exists.",
        data: null,
      });
    }

    if (error.name === "ValidationError") {
      const validationErrors = Object.values(error.errors).map(
        (err) => err.message
      );
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Validation error",
        data: validationErrors,
      });
    }

    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while creating the product",
      data: null,
    });
  }
};
// get all products
export const getProducts = async (req, res) => {
  try {
    const projection = "-__v -createdAt -updatedAt";
    req.projection = projection;

    // Store the original json method
    const originalJson = res.json;

    // Override the json method to transform images
    res.json = function (data) {
      // Transform image objects to paths
      if (data.data && Array.isArray(data.data)) {
        data.data = data.data.map((product) => {
          const productObj = product.toObject ? product.toObject() : product;

          if (productObj.image && productObj.image.data) {
            productObj.image = encodeURI(productObj.image.data);
          }

          return productObj;
        });
      }

      // Call the original json method with modified data
      return originalJson.call(this, data);
    };

    return getAll(Product)(req, res);
  } catch (error) {
    console.error("Error fetching products:", error);
    return res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving products",
      data: null,
    });
  }
};
// product by slug return the selected product
export const getProductBySlug = async (req, res) => {
  try {
    const slug = req.params.slug;
    const projection = req.projection || "";

    const doc = await Product.findOne({ slug })
      .select(projection)
      .populate("category", "name slug")
      .exec();

    if (!doc) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Product not found",
        data: null,
      });
    }

    // Transform image object to path string in the response
    const transformedDoc = doc.toObject ? doc.toObject() : doc;

    // If the document has an image object with data property, format it properly
    if (transformedDoc.image && transformedDoc.image.data) {
      transformedDoc.image = encodeURI(transformedDoc.image.data);
    }

    // Get 6 random products excluding the current one
    const productsCount = await Product.countDocuments({
      _id: { $ne: doc._id },
    });
    const randomProducts = [];

    if (productsCount > 0) {
      // Get 6 random products or all if fewer than 6 exist
      const limit = Math.min(6, productsCount);

      // Aggregate to get random products
      const randomProductsData = await Product.aggregate([
        { $match: { _id: { $ne: doc._id } } },
        { $sample: { size: limit } },
        {
          $project: { name: 1, slug: 1, image: 1, category: 1, price: 1 },
        },
      ]);

      // Transform product images
      randomProductsData.forEach((product) => {
        if (product.image && product.image.data) {
          product.image = encodeURI(product.image.data);
        }
        randomProducts.push(product);
      });
    }

    res.status(200).json({
      status: 200,
      success: true,
      message: "Product retrieved successfully",
      data: {
        ...transformedDoc,
        randomProducts: randomProducts,
      },
    });
  } catch (error) {
    console.error("Error getting product:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving the product",
      data: error.message,
    });
  }
};
// Custom update product function that handles file uploads
export const updateProduct = async (req, res) => {
  try {
    const slug = req.params.slug;
    const { name, description, price, category, slug: newSlug } = req.body;

    // Find the product by slug
    const product = await Product.findOne({ slug });
    if (!product) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Product not found",
        data: null,
      });
    }

    // Prepare update data
    const updateData = {};

    // Update basic fields if provided
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = Number(price);
    if (category !== undefined) updateData.category = category;
    if (newSlug !== undefined) updateData.slug = newSlug;

    // Handle image upload if present
    if (req.file) {
      updateData.image = {
        data: getFullFilePath(req, "products", "image"),
        contentType: req.file.mimetype,
        filename: req.file.originalname,
      };
    }

    // Handle videoTrailer data if present
    if (req.body.videoTrailerJSON) {
      try {
        if (
          req.body.videoTrailerJSON === "null" ||
          req.body.videoTrailerJSON === ""
        ) {
          updateData.videoTrailer = null;
        } else {
          updateData.videoTrailer = JSON.parse(req.body.videoTrailerJSON);
        }
      } catch (err) {
        console.error("Error parsing videoTrailerJSON:", err);
      }
    }

    // Update the product
    const updatedProduct = await Product.findByIdAndUpdate(
      product._id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedProduct) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Product not found",
        data: null,
      });
    }

    // Transform image object to path string in the response
    const transformedProduct = updatedProduct.toObject
      ? updatedProduct.toObject()
      : updatedProduct;
    if (transformedProduct.image && transformedProduct.image.data) {
      transformedProduct.image = encodeURI(transformedProduct.image.data);
    }

    res.status(200).json({
      status: 200,
      success: true,
      message: "Product updated successfully",
      data: transformedProduct,
    });
  } catch (error) {
    console.error("Error updating product:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        status: 409,
        success: false,
        message: "Duplicate entry. This slug already exists.",
        data: null,
      });
    }

    if (error.name === "ValidationError") {
      const validationErrors = Object.values(error.errors).map(
        (err) => err.message
      );
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Validation error",
        data: validationErrors,
      });
    }

    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while updating the product",
      data: null,
    });
  }
};
// delete product
export const deleteProduct = deleteOne(Product);

// Toggle product promotion status
export const togglePromotedStatus = async (req, res) => {
  try {
    const { slug } = req.params;

    // Find the product by slug
    const product = await Product.findOne({ slug });

    if (!product) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Product not found",
        data: null,
      });
    }

    // If we're promoting this product, first remove promoted status from any currently promoted products
    if (!product.promoted) {
      await Product.updateMany({ promoted: true }, { promoted: false });
    }

    // Toggle the promoted status
    product.promoted = !product.promoted;
    await product.save();

    // Transform image object to path string in the response
    const transformedProduct = product.toObject ? product.toObject() : product;
    if (transformedProduct.image && transformedProduct.image.data) {
      transformedProduct.image = encodeURI(transformedProduct.image.data);
    }

    res.status(200).json({
      status: 200,
      success: true,
      message: `Product ${
        product.promoted ? "promoted" : "unpromoted"
      } successfully`,
      data: transformedProduct,
    });
  } catch (error) {
    console.error("Error toggling product promotion:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while updating the product promotion status",
      data: null,
    });
  }
};

// Get products with optional category filter and always include all categories
export const getProductsWithCategoryFilter = async (req, res) => {
  try {
    const { categorySlug } = req.params;
    const productProjection =
      "name slug category price description image promoted";
    const categoryProjection = "name slug -_id";

    console.log(
      "getProductsWithCategoryFilter called with params:",
      req.params
    );
    console.log("Category slug:", categorySlug);

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Step 1: Get all categories (always needed for UI)
    const categories = await ProductCategory.find()
      .select(categoryProjection)
      .exec();

    console.log(`Found ${categories.length} categories`);

    // Step 2: Get products based on category filter
    let products;
    let selectedCategory = null;
    let totalProducts = 0;

    // Query to filter products by category if provided
    const query = {};

    if (categorySlug) {
      // Check if the category exists - we need the _id for filtering, so don't exclude it
      selectedCategory = await ProductCategory.findOne({ slug: categorySlug })
        .select("name slug _id")
        .exec();

      console.log("Selected category:", selectedCategory);

      if (!selectedCategory) {
        return res.status(404).json({
          status: 404,
          success: false,
          message: "Category not found",
          data: null,
        });
      }

      // Set the query filter to the selected category
      query.category = selectedCategory._id;
      console.log("Query filter:", query);
    }

    // Count total products for pagination
    totalProducts = await Product.countDocuments(query);
    console.log(`Total products matching query: ${totalProducts}`);

    // Get paginated products
    products = await Product.find(query)
      .select(productProjection)
      .populate("category", "name slug")
      .skip(skip)
      .limit(limit)
      .exec();

    console.log(`Retrieved ${products.length} products for current page`);

    // Transform image objects to paths
    const transformedProducts = products.map((product) => {
      const productObj = product.toObject ? product.toObject() : product;

      if (productObj.image && productObj.image.data) {
        productObj.image = encodeURI(productObj.image.data);
      }

      return productObj;
    });

    // Return products, categories, and pagination info
    return res.status(200).json({
      status: 200,
      success: true,
      message: categorySlug
        ? "Products filtered by category retrieved successfully"
        : "All products and categories retrieved successfully",
      data: {
        products: transformedProducts,
        categories: categories,
        selectedCategory: selectedCategory,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalProducts / limit),
          limit,
          totalProducts,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching products and categories:", error);
    return res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving products and categories",
      data: error.message,
    });
  }
};
