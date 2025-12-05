import ProductCategory from "../Modules/ProductCategory.model.js";
import Product from "../Modules/Product.model.js";
import {
  createOne,
  getAll,
  getOne,
  updateOneWithSlug,
  deleteOne,
} from "../Services/crud/crudFunctions.js";
import { getFullFilePath } from "../upload/upload.js";

// Custom create product category function that handles file uploads
export const createProductCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        status: 400,
        success: false,
        message: "Name is required",
        data: null,
      });
    }

    // Prepare category data
    const categoryData = {
      name,
      description,
    };

    // Handle image upload if present
    if (req.file) {
      categoryData.image = {
        data: getFullFilePath(req, 'categories', 'image'),
        contentType: req.file.mimetype,
        filename: req.file.originalname,
      };
    }

    // Create the category
    const category = await ProductCategory.create(categoryData);

    // Transform image object to path string in the response
    const transformedCategory = category.toObject ? category.toObject() : category;
    if (transformedCategory.image && transformedCategory.image.data) {
      transformedCategory.image = encodeURI(transformedCategory.image.data);
    }

    res.status(201).json({
      status: 201,
      success: true,
      message: "Category created successfully",
      data: transformedCategory,
    });
  } catch (error) {
    console.error("Error creating category:", error);
    
    if (error.code === 11000) {
      return res.status(409).json({
        status: 409,
        success: false,
        message: "Duplicate entry. This category already exists.",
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
      message: "An error occurred while creating the category",
      data: null,
    });
  }
};

// get all product categories
export const getProductCategories = (req, res) => {
  const projection = "-__v -createdAt -updatedAt";
  req.projection = projection;
  return getAll(ProductCategory)(req, res);
};

// product category by slug return the selected category
export const getProductCategoryById = (req, res) => {
  const projection = "-__v -createdAt -updatedAt";
  req.projection = projection;
  return getOne(ProductCategory)(req, res);
};

// Custom update product category function that handles file uploads
export const updateProductCategory = async (req, res) => {
  try {
    const slug = req.params.slug;
    const { name, description, slug: newSlug } = req.body;

    // Find the category by slug
    const category = await ProductCategory.findOne({ slug });
    if (!category) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Category not found",
        data: null,
      });
    }

    // Prepare update data
    const updateData = {};
    
    // Update basic fields if provided
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (newSlug !== undefined) updateData.slug = newSlug;

    // Handle image upload if present
    if (req.file) {
      updateData.image = {
        data: getFullFilePath(req, 'categories', 'image'),
        contentType: req.file.mimetype,
        filename: req.file.originalname,
      };
    }

    // Update the category
    const updatedCategory = await ProductCategory.findByIdAndUpdate(
      category._id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCategory) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Category not found",
        data: null,
      });
    }

    // Transform image object to path string in the response
    const transformedCategory = updatedCategory.toObject ? updatedCategory.toObject() : updatedCategory;
    if (transformedCategory.image && transformedCategory.image.data) {
      transformedCategory.image = encodeURI(transformedCategory.image.data);
    }

    res.status(200).json({
      status: 200,
      success: true,
      message: "Category updated successfully",
      data: transformedCategory,
    });
  } catch (error) {
    console.error("Error updating category:", error);
    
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
      message: "An error occurred while updating the category",
      data: null,
    });
  }
};

// delete product category
export const deleteProductCategory = deleteOne(ProductCategory);

// products by category slug return the products that are related to the category
export const getProductsByCategory = async (req, res) => {
  try {
    const { slug } = req.params;
    const categoryProjection = "-__v -createdAt -updatedAt";
    const productProjection = "name slug price description image -_id";

    // Find the category by slug
    const category = await ProductCategory.findOne({ slug })
      .select(categoryProjection)
      .exec();

    if (!category) {
      return res.status(404).json({
        status: 404,
        success: false,
        message: "Category not found",
        data: null,
      });
    }

    // Find products with that category ID
    const products = await Product.find({ category: category._id })
      .select(productProjection)
      .exec();

    // Transform image objects to paths
    const transformedProducts = products.map((product) => {
      const productObj = product.toObject ? product.toObject() : product;

      if (productObj.image && productObj.image.data) {
        productObj.image = encodeURI(productObj.image.data);
      }

      return productObj;
    });

    res.status(200).json({
      status: 200,
      success: true,
      message: "Products retrieved successfully",
      data: {
        category,
        products: transformedProducts,
      },
    });
  } catch (error) {
    console.error("Error getting products by category:", error);
    res.status(500).json({
      status: 500,
      success: false,
      message: "An error occurred while retrieving products",
      data: error.message,
    });
  }
};
