const Product=require("../models/Product");
const Firm=require("../models/Firm");
const { uploadImage } = require("../middlewares/uploadMiddleware");
const { createStorageService } = require("../services/storageService");
const { cleanupRejectedUpload } = require("../services/uploadCleanup");

const addProduct=async(req,res)=>{
    let storage;
    let image;
    let documentSaved = false;

    try{
        const {productName,price,category,bestSeller,description}=req.body;


        const firmId=req.params.firmId;
        const firm=await Firm.findById(firmId);

        if(!firm){
            return res.status(404).json({
                error: "New firm found",
            })
        }


        if (req.file) {
            storage = createStorageService();
            image = await storage.saveImage(req.file);
        }

        const product=new Product({
            productName,price,category,bestSeller,description,image,firm:firm._id
        })

        const savedProduct=await product.save();
        documentSaved = true;
        firm.products.push(savedProduct._id);

        await firm.save();
        res.status(200).json({
            success: true,
            message: "Product added successfully",
            product: savedProduct
        })

    }catch(error){
        await cleanupRejectedUpload({
            storage,
            filename: image,
            documentSaved,
            error
        });

        if ([400, 413, 415].includes(error.statusCode)) {
            return res.status(error.statusCode).json({
                success: false,
                error: error.message
            });
        }

        console.error("Product creation failed");
        return res.status(500).json({
            error:"Internal server error"
        })
    }
}


const  getProductByFirm=async(req,res)=>{
   try {

    const firmId=req.params.firmId;
    const firm=await Firm.findById(firmId);

    if(!firm){
        return res.status(404).json({
            error:"No firm found"
        });
    }
    
    const restaurantname=firm.firmName;
    const products=await Product.find({firm:firmId});
    res.status(200).json({restaurantname, products});
   } catch (error) {
    
   }
}


const deleteProductById=async(req,res)=>{
    try{
        const productId=req.params.productId;
        const deletedProduct=await Product.findByIdAndDelete(productId);

        if(!deletedProduct){
            return res.status(404).json({
                error:"No product found"
            });
        }
        
        // Send success response
        return res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });
        
    }catch(error){
        console.error(error);
        return res.status(500).json({
            error:"Internal server error"
        })
    }   
}

module.exports={addProduct:[uploadImage,addProduct],getProductByFirm, deleteProductById};