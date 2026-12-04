const express=require('express');
const path=require('path');
const firmController=require('../controllers/firmController');
const verifyToken=require('../middlewares/verifyToken');

const router=express.Router();

router.post('/addFirm',verifyToken,firmController.addFirm);

router.get('/uploads/:imageName',(req,res)=>{
    const imageName=req.params.imageName;
    res.setHeader('Content-Type','image/jpeg');
    res.sendFile(path.join(__dirname,'..','uploads',imageName));
});

router.delete('/:firmId',firmController.deleteFirmById);


module.exports=router;