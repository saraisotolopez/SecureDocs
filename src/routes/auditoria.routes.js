const { Router } = require('express');
const { autenticar } = require('../middlewares/auth');
const { rbac } = require('../middlewares/rbac');
const asyncHandler = require('../utils/asyncHandler');
const auditoria = require('../controllers/auditoriaController');

const router = Router();
router.use(asyncHandler(autenticar));
router.get('/', rbac('VER_AUDITORIA'), asyncHandler(auditoria.listar));
module.exports = router;
