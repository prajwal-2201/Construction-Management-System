// Project management
document.addEventListener('DOMContentLoaded', () => {
    setupProjectHandlers();
});

function setupProjectHandlers() {
    // New project button
    document.getElementById('newProjectBtn').addEventListener('click', () => {
        openNewProjectModal();
    });

    // Project select dropdown
    document.getElementById('projectSelect').addEventListener('change', (e) => {
        const projectId = e.target.value;
        if (projectId) {
            window.setCurrentProjectId(projectId);
        } else {
            window.setCurrentProjectId(null);
        }
    });

    // Project form submission
    document.getElementById('projectForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveProject();
    });
}

async function loadProjects() {
    try {
        const projects = await window.apiCall('/projects');
        populateProjectSelect(projects);
    } catch (error) {
        console.error('Error loading projects:', error);
    }
}

function populateProjectSelect(projects) {
    const select = document.getElementById('projectSelect');
    select.innerHTML = '<option value="">Select a Project</option>';
    
    projects.forEach(project => {
        const option = document.createElement('option');
        option.value = project.id;
        option.textContent = `${project.name} - ${project.owner_name}`;
        select.appendChild(option);
    });
}

function openNewProjectModal() {
    document.getElementById('projectModalTitle').textContent = 'New Project';
    document.getElementById('projectForm').reset();
    document.getElementById('projectId').value = '';
    document.getElementById('startDate').valueAsDate = new Date();
    window.openModal('projectModal');
}

function openEditProjectModal(project) {
    document.getElementById('projectModalTitle').textContent = 'Edit Project';
    document.getElementById('projectId').value = project.id;
    document.getElementById('projectName').value = project.name;
    document.getElementById('projectAddress').value = project.address || '';
    document.getElementById('ownerName').value = project.owner_name;
    document.getElementById('startDate').value = project.start_date || '';
    document.getElementById('projectStatus').value = project.status || 'active';
    document.getElementById('projectSqft').value = project.square_feet || '';
    document.getElementById('projectFloors').value = project.floors || 'G';
    document.getElementById('agreedAmount').value = project.agreed_amount || '';
    window.openModal('projectModal');
}

async function saveProject() {
    const projectId = document.getElementById('projectId').value;
    const sqft = document.getElementById('projectSqft').value;
    const floors = document.getElementById('projectFloors').value;

    if (!sqft || !floors) {
        alert('Please enter area (sqft) and floors to auto-estimate cost');
        return;
    }
    
    const projectData = {
        name: document.getElementById('projectName').value,
        address: document.getElementById('projectAddress').value,
        owner_name: document.getElementById('ownerName').value,
        start_date: document.getElementById('startDate').value,
        status: document.getElementById('projectStatus').value,
        square_feet: sqft || null,
        floors: floors,
        agreed_amount: document.getElementById('agreedAmount').value || null
    };

    try {
        if (projectId) {
            await window.apiCall(`/projects/${projectId}`, 'PUT', projectData);
        } else {
            await window.apiCall('/projects', 'POST', projectData);
        }
        
        window.closeModal('projectModal');
        await loadProjects();
        await loadDashboard();
        alert('Project saved successfully!');
    } catch (error) {
        console.error('Error saving project:', error);
    }
}

async function deleteProject(projectId) {
    if (!confirm('Are you sure you want to delete this project? This will also delete all related materials, labour, and payment records.')) {
        return;
    }

    try {
        await window.apiCall(`/projects/${projectId}`, 'DELETE');
        await loadProjects();
        await loadDashboard();
        if (window.currentProjectId() == projectId) {
            window.setCurrentProjectId(null);
            document.getElementById('projectSelect').value = '';
        }
        alert('Project deleted successfully!');
    } catch (error) {
        console.error('Error deleting project:', error);
    }
}

// Make functions available globally
window.loadProjects = loadProjects;
window.openEditProjectModal = openEditProjectModal;
window.deleteProject = deleteProject;

