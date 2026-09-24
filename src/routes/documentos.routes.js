const { Router } = require('express');
const { autenticar } = require('../middlewares/auth');
const { rbac } = require('../middlewares/rbac');
const asyncHandler = require('../utils/asyncHandler');
const documentos = require('../controllers/documentoController');

const router = Router();
router.use(asyncHandler(autenticar));
router.get('/', rbac('CONSULTAR_DOCUMENTO'), asyncHandler(documentos.listar));
router.get('/:id', rbac('CONSULTAR_DOCUMENTO'), asyncHandler(documentos.obtener));
router.post('/', rbac('CREAR_DOCUMENTO'), asyncHandler(documentos.crear));
router.put('/:id', rbac('MODIFICAR_DOCUMENTO'), asyncHandler(documentos.modificar));
router.delete('/:id', rbac('ELIMINAR_DOCUMENTO'), asyncHandler(documentos.eliminar));
router.post('/:id/aprobar', rbac('APROBAR_DOCUMENTO'), asyncHandler(documentos.aprobar));
module.exports = router;
