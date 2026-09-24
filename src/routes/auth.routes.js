const { Router } = require('express');
const { autenticar } = require('../middlewares/auth');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../controllers/authController');

const router = Router();
router.post('/login', asyncHandler(auth.login));
router.get('/me', asyncHandler(autenticar), asyncHandler(auth.perfil));
router.post('/logout', asyncHandler(autenticar), asyncHandler(auth.logout));
module.exports = router;
