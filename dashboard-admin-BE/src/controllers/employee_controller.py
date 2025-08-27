from flask import Blueprint, request, jsonify

# Create the Blueprint
employee_bp = Blueprint('employee', __name__)

@employee_bp.route('/', methods=['GET'])
def get_all_employees():
    # Get all employees endpoint
    return jsonify({"message": "Get all employees"})

@employee_bp.route('/<int:employee_id>', methods=['GET'])
def get_employee(employee_id):
    # Get single employee endpoint
    return jsonify({"message": f"Get employee {employee_id}"})

@employee_bp.route('/', methods=['POST'])
def create_employee():
    # Create employee endpoint
    data = request.get_json()
    return jsonify({"message": "Create employee"})

@employee_bp.route('/<int:employee_id>', methods=['PUT'])
def update_employee(employee_id):
    # Update employee endpoint
    data = request.get_json()
    return jsonify({"message": f"Update employee {employee_id}"})

@employee_bp.route('/<int:employee_id>', methods=['DELETE'])
def delete_employee(employee_id):
    # Delete employee endpoint
    return jsonify({"message": f"Delete employee {employee_id}"})

@employee_bp.route('/<int:employee_id>/face', methods=['POST'])
def register_face(employee_id):
    # Register employee face endpoint
    return jsonify({"message": f"Register face for employee {employee_id}"})