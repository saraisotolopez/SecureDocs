const { Router } = require('express');
const { autenticar } = require('../middlewares/auth');
const { rbac } = require('../middlewares/rbac');
const asyncHandler = require('../utils/asyncHandler');
const usuarios = require('../controllers/usuarioController');

const router = Router();
router.use(asyncHandler(autenticar));
router.get('/', rbac('GESTIONAR_USUARIOS'), asyncHandler(usuarios.listar));
router.get('/roles', rbac('ASIGNAR_ROLES'), asyncHandler(usuarios.listarRoles));
router.get('/departamentos', rbac('GESTIONAR_USUARIOS'), asyncHandler(usuarios.listarDepartamentos));
router.post('/', rbac('GESTIONAR_USUARIOS'), rbac('ASIGNAR_ROLES'), asyncHandler(usuarios.crear));
router.patch('/:id/rol', rbac('ASIGNAR_ROLES'), asyncHandler(usuarios.asignarRol));
router.put('/:id', rbac('GESTIONAR_USUARIOS'), asyncHandler(usuarios.actualizar));
module.exports = router;
