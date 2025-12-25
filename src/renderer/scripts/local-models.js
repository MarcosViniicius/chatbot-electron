
function setupLocalModels() {
    const modelItems = document.querySelectorAll('.local-model-item');
    
    modelItems.forEach(item => {
        const modelId = item.getAttribute('data-model');
        const btn = item.querySelector('.action-btn');
        
        // Check initial status
        window.chat.checkLocalModel(modelId).then(status => {
            updateModelStatus(item, status);
        });

        btn.addEventListener('click', async () => {
            if (btn.classList.contains('download-btn')) {
                // Start Download
                btn.disabled = true;
                btn.textContent = 'Iniciando...';
                item.querySelector('.progress-container').style.display = 'flex';
                window.chat.downloadLocalModel(modelId);
            } else if (btn.classList.contains('delete-btn')) {
                // Delete
                if(confirm('Tem certeza que deseja excluir este modelo?')) {
                    await window.chat.deleteLocalModel(modelId);
                    updateModelStatus(item, 'not-downloaded');
                }
            }
        });
    });

    // Listen for progress
    window.chat.onDownloadProgress((data) => {
        const item = document.querySelector(`.local-model-item[data-model="${data.modelId}"]`);
        if (item) {
            const progressContainer = item.querySelector('.progress-container');
            const progressBar = item.querySelector('.progress-fill');
            const progressText = item.querySelector('.progress-text');
            
            progressContainer.style.display = 'flex';
            progressBar.style.width = `${data.progress}%`;
            progressText.textContent = `${Math.round(data.progress)}%`;
            
            if (data.progress >= 100) {
                updateModelStatus(item, 'ready');
            }
        }
    });
}

function updateModelStatus(item, status) {
    const btn = item.querySelector('.action-btn');
    const progressContainer = item.querySelector('.progress-container');
    
    if (status === 'ready') {
        btn.textContent = 'Excluir';
        btn.classList.remove('download-btn');
        btn.classList.add('delete-btn');
        btn.disabled = false;
        progressContainer.style.display = 'none';
    } else if (status === 'downloading') {
        btn.textContent = 'Baixando...';
        btn.disabled = true;
        progressContainer.style.display = 'flex';
    } else {
        btn.textContent = 'Baixar';
        btn.classList.remove('delete-btn');
        btn.classList.add('download-btn');
        btn.disabled = false;
        progressContainer.style.display = 'none';
    }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { setupLocalModels, updateModelStatus };
}