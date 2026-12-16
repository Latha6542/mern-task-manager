const express = require('express');
const ctrl = require('../controllers/taskController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').get(ctrl.getTasks).post(ctrl.createTask);
router.get('/stats', ctrl.getStats);
router
  .route('/:id')
  .all(validateObjectId)
  .get(ctrl.getTaskById)
  .put(ctrl.updateTask)
  .delete(ctrl.deleteTask);

module.exports = router;
