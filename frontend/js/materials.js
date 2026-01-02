// Materials management
document.addEventListener('DOMContentLoaded', () => {
    setupMaterialHandlers();
});

let allMaterialsData = [];

function setupMaterialHandlers() {
    // Add material button
    document.getElementById('addMaterialBtn').addEventListener('click', () => {
        openNewMaterialModal();
    });

    // Material form submission
    document.getElementById('materialForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveMaterial();
    });

    // Search functionality
    document.getElementById('materialSearch').addEventListener('input', (e) => {
        filterMaterials(e.target.value);
    });

    // Auto-calculate total cost
    const quantityInput = document.getElementById('materialQuantity');
    const unitPriceInput = document.getElementById('materialUnitPrice');
    
    [quantityInput, unitPriceInput].forEach(input => {
        input.addEventListener('input', calculateMaterialTotal);
    });
}

function calculateMaterialTotal() {
    const quantity = parseFloat(document.getElementById('materialQuantity').value) || 0;
    const unitPrice = parseFloat(document.getElementById('materialUnitPrice').value) || 0;
    // Total is calculated automatically on the backend, but we can show a preview
}

async function loadMaterialsData() {
    if (!window.currentProjectId()) {
        document.getElementById('materialsTable').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const materials = await window.apiCall(`/materials/project/${window.currentProjectId()}`);
        allMaterialsData = materials;
        displayMaterialsTable(materials);
    } catch (error) {
        console.error('Error loading materials:', error);
    }
}

function filterMaterials(searchTerm) {
    if (!searchTerm) {
        displayMaterialsTable(allMaterialsData);
        return;
    }

    const filtered = allMaterialsData.filter(material => {
        const searchLower = searchTerm.toLowerCase();
        return (
            material.name.toLowerCase().includes(searchLower) ||
            (material.supplier && material.supplier.toLowerCase().includes(searchLower)) ||
            material.unit.toLowerCase().includes(searchLower)
        );
    });

    displayMaterialsTable(filtered);
}

function displayMaterialsTable(materials) {
    const container = document.getElementById('materialsTable');
    
    if (!materials || materials.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No materials added yet. Click "Add Material" to get started.</p></div>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Material Name</th>
                    <th>Quantity</th>
                    <th>Unit</th>
                    <th>Unit Price</th>
                    <th>Supplier</th>
                    <th>Total Cost</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    let grandTotal = 0;

    materials.forEach(material => {
        grandTotal += parseFloat(material.total_cost);
        html += `
            <tr>
                <td>${window.formatDate(material.date)}</td>
                <td>${material.name}</td>
                <td>${material.quantity}</td>
                <td>${material.unit}</td>
                <td>${window.formatCurrency(material.unit_price)}</td>
                <td>${material.supplier || 'N/A'}</td>
                <td><strong>${window.formatCurrency(material.total_cost)}</strong></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary" onclick="openEditMaterialModal(${material.id})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteMaterial(${material.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
            <tfoot>
                <tr style="background: #f8f9fa; font-weight: bold;">
                    <td colspan="6" style="text-align: right;">Grand Total:</td>
                    <td>${window.formatCurrency(grandTotal)}</td>
                    <td></td>
                </tr>
            </tfoot>
        </table>
    `;

    container.innerHTML = html;
}

function openNewMaterialModal() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    document.getElementById('materialModalTitle').textContent = 'Add Material';
    document.getElementById('materialForm').reset();
    document.getElementById('materialId').value = '';
    document.getElementById('materialDate').valueAsDate = new Date();
    window.openModal('materialModal');
}

async function openEditMaterialModal(materialId) {
    try {
        const material = await window.apiCall(`/materials/${materialId}`);
        
        document.getElementById('materialModalTitle').textContent = 'Edit Material';
        document.getElementById('materialId').value = material.id;
        document.getElementById('materialName').value = material.name;
        document.getElementById('materialQuantity').value = material.quantity;
        document.getElementById('materialUnit').value = material.unit;
        document.getElementById('materialUnitPrice').value = material.unit_price;
        document.getElementById('materialSupplier').value = material.supplier || '';
        document.getElementById('materialDate').value = material.date;
        
        window.openModal('materialModal');
    } catch (error) {
        console.error('Error loading material:', error);
    }
}

async function saveMaterial() {
    const materialId = document.getElementById('materialId').value;
    const materialData = {
        project_id: window.currentProjectId(),
        name: document.getElementById('materialName').value,
        quantity: parseFloat(document.getElementById('materialQuantity').value),
        unit: document.getElementById('materialUnit').value,
        unit_price: parseFloat(document.getElementById('materialUnitPrice').value),
        supplier: document.getElementById('materialSupplier').value,
        date: document.getElementById('materialDate').value
    };

    try {
        if (materialId) {
            await window.apiCall(`/materials/${materialId}`, 'PUT', materialData);
        } else {
            await window.apiCall('/materials', 'POST', materialData);
        }
        
        window.closeModal('materialModal');
        await loadMaterialsData();
        await loadDashboard();
        alert('Material saved successfully!');
    } catch (error) {
        console.error('Error saving material:', error);
    }
}

async function deleteMaterial(materialId) {
    if (!confirm('Are you sure you want to delete this material entry?')) {
        return;
    }

    try {
        await window.apiCall(`/materials/${materialId}`, 'DELETE');
        await loadMaterialsData();
        await loadDashboard();
        alert('Material deleted successfully!');
    } catch (error) {
        console.error('Error deleting material:', error);
    }
}

// Make functions available globally
window.loadMaterialsData = loadMaterialsData;
window.openEditMaterialModal = openEditMaterialModal;
window.deleteMaterial = deleteMaterial;

