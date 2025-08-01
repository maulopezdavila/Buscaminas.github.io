// Buscamininas


// Maudiel López Dávila


// Configuración del juego
const DIFFICULTY_SETTINGS = { // Objeto con la configuración para cada nivel de dificultad
    easy: { size: 8, mines: 10 }, // Dificultad "fácil": tablero de 8x8 y 10 minas
    medium: { size: 12, mines: 30 }, // Dificultad "media": tablero de 12x12 y 30 minas
    hard: { size: 16, mines: 60 } // Dificultad "difícil": tablero de 16x16 y 60 minas
};

let currentDifficulty = 'easy'; // Dificultad actual inicializada como "fácil"
let board = []; // Matriz que representa el tablero del juego
let gameOver = false; // Variable para controlar el estado del juego (terminado o no)
let timeInterval; // Variable para almacenar el intervalo del temporizador
let minesLeft; // Variable que indica cuántas minas quedan sin marcar
let timer = 0; // Contador de segundos del temporizador
let streak = 0; // Racha de victorias consecutivas
let isFirstClick = true; // Bandera para controlar el primer clic (para evitar minas en la primera jugada)
let lastGameWon = false; // Bandera para saber si el juego anterior fue ganado

// Elementos del DOM
const boardElement = document.getElementById('board'); // Referencia al elemento del tablero
const newGameButton = document.getElementById('new-game'); // Referencia al botón "Nuevo Juego"
const mineCountElement = document.getElementById('mine-count'); // Referencia al contador de minas
const timerElement = document.getElementById('timer'); // Referencia al temporizador
const streakElement = document.getElementById('streak'); // Referencia a la racha de victorias
const difficultySelect = document.getElementById('difficulty-select'); // Referencia al menú de selección de dificultad
const modal = document.getElementById('message-modal'); // Referencia al modal para mensajes
const modalTitle = document.getElementById('modal-title'); // Referencia al título del modal
const modalMessage = document.getElementById('modal-message'); // Referencia al mensaje del modal
const modalButton = document.getElementById('modal-button'); // Referencia al botón dentro del modal

// Inicializar el juego cuando se carga la página
document.addEventListener('DOMContentLoaded', initGame); // Ejecuta initGame cuando se carga el DOM
newGameButton.addEventListener('click', () => { // Agrega un evento clic al botón "Nuevo Juego"
    // Si el juego anterior fue perdido, reiniciar la racha
    if (!lastGameWon) { // Si el juego anterior no fue ganado
        streak = 0; // Reinicia la racha de victorias
    }
    initGame(); // Inicializa un nuevo juego
});
difficultySelect.addEventListener('change', (e) => { // Agrega evento para detectar cambio en la selección de dificultad
    currentDifficulty = e.target.value; // Actualiza la dificultad actual según la selección
    initGame(); // Reinicia el juego con la nueva dificultad
});
modalButton.addEventListener('click', () => { // Agrega evento clic al botón del modal
    modal.classList.remove('show'); // Oculta el modal al hacer clic en el botón
});

// Función para mostrar el modal
function showModal(title, message) { // Función que muestra el modal con un título y un mensaje específico
    modalTitle.textContent = title; // Actualiza el título del modal
    modalMessage.textContent = message; // Actualiza el mensaje del modal
    modal.classList.add('show'); // Muestra el modal añadiendo la clase "show"
}

// Función para inicializar el juego
function initGame() { // Función principal para iniciar/reiniciar el juego
    // Reiniciar variables
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración según la dificultad seleccionada
    board = []; // Reinicia la matriz del tablero
    gameOver = false; // Reinicia el estado del juego a "no terminado"
    minesLeft = settings.mines; // Reinicia la cantidad de minas restantes según la configuración
    timer = 0; // Reinicia el temporizador
    isFirstClick = true; // Marca que el próximo clic será el primero
    lastGameWon = false; // Resetea la bandera de victoria del juego anterior
    clearInterval(timeInterval); // Limpia el intervalo previo del temporizador, si existe
    
    // Iniciar el temporizador
    timeInterval = setInterval(() => { // Configura un intervalo que se ejecuta cada segundo
        timer++; // Incrementa el contador del temporizador en 1 segundo
        timerElement.textContent = `⏱️ ${timer}`; // Actualiza el elemento del temporizador en el DOM
    }, 1000); // Intervalo de 1000 milisegundos (1 segundo)

    // Actualizar contador de minas y racha
    mineCountElement.textContent = `💣 ${minesLeft}`; // Actualiza el contador de minas en el DOM
    streakElement.textContent = `🔥 ${streak}`; // Actualiza la racha de victorias en el DOM
    
    // Ajustar el tamaño del tablero según la dificultad
    boardElement.style.gridTemplateColumns = `repeat(${settings.size}, var(--cell-size))`; // Define el número de columnas del grid
    boardElement.style.gridTemplateRows = `repeat(${settings.size}, var(--cell-size))`; // Define el número de filas del grid
    
    // Crear el tablero
    createBoard(); // Llama a la función para crear la estructura del tablero
    
    // Renderizar el tablero
    renderBoard(); // Llama a la función que dibuja el tablero en el DOM
}

// Función para crear el tablero vacío
function createBoard() { // Función que inicializa la matriz del tablero con celdas vacías
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración de dificultad actual
    boardElement.innerHTML = ''; // Limpia el contenido previo del tablero en el DOM
    for (let i = 0; i < settings.size; i++) { // Itera sobre las filas según el tamaño configurado
        board[i] = []; // Inicializa la fila en la matriz del tablero
        for (let j = 0; j < settings.size; j++) { // Itera sobre las columnas
            board[i][j] = { // Inicializa cada celda con las propiedades por defecto
                isMine: false, // Indica que no es mina por defecto
                isRevealed: false, // Indica que la celda no se ha revelado
                isFlagged: false, // Indica que la celda no está marcada con bandera
                adjacentMines: 0 // Número de minas adyacentes, inicialmente 0
            };
        }
    }
}

// Función para colocar minas evitando la primera celda clickeada y sus alrededores
function placeMines(firstRow, firstCol) { // Función que coloca minas en el tablero, evitando la zona del primer clic
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración actual
    let minesPlaced = 0; // Inicializa el contador de minas colocadas en 0
    
    // Crear lista de celdas seguras alrededor del primer clic
    const safeCells = new Set(); // Crea un conjunto para almacenar las coordenadas seguras
    for (let i = -1; i <= 1; i++) { // Itera sobre las filas adyacentes al primer clic
        for (let j = -1; j <= 1; j++) { // Itera sobre las columnas adyacentes al primer clic
            const newRow = firstRow + i; // Calcula la fila adyacente
            const newCol = firstCol + j; // Calcula la columna adyacente
            if (newRow >= 0 && newRow < settings.size &&  // Verifica que la fila esté dentro del tablero
                newCol >= 0 && newCol < settings.size) {  // Verifica que la columna esté dentro del tablero
                safeCells.add(`${newRow},${newCol}`); // Agrega la celda a la lista de celdas seguras
            }
        }
    }

    while (minesPlaced < settings.mines) { // Bucle que continúa hasta colocar todas las minas requeridas
        const row = Math.floor(Math.random() * settings.size); // Selecciona aleatoriamente una fila
        const col = Math.floor(Math.random() * settings.size); // Selecciona aleatoriamente una columna
        const cellKey = `${row},${col}`; // Genera una clave para identificar la celda
        // Verifica que la celda seleccionada no contenga ya una mina y no sea una celda segura
        if (!board[row][col].isMine && !safeCells.has(cellKey)) {
            board[row][col].isMine = true; // Coloca una mina en la celda
            minesPlaced++; // Incrementa el contador de minas colocadas
        }
    }
}

// Función para calcular números adyacentes a las minas
function calculateNumbers() { // Función que calcula y asigna el número de minas adyacentes para cada celda
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración de dificultad
    for (let row = 0; row < settings.size; row++) { // Itera por cada fila del tablero
        for (let col = 0; col < settings.size; col++) { // Itera por cada columna
            if (!board[row][col].isMine) { // Si la celda no es una mina
                board[row][col].adjacentMines = countAdjacentMines(row, col); // Calcula y asigna el número de minas adyacentes
            }
        }
    }
}

// Función para contar las minas adyacentes a una celda específica
function countAdjacentMines(row, col) { // Función que retorna la cantidad de minas en las celdas adyacentes
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración actual
    let count = 0; // Inicializa el contador de minas adyacentes en 0
    
    for (let i = -1; i <= 1; i++) { // Itera sobre las filas adyacentes a la celda
        for (let j = -1; j <= 1; j++) { // Itera sobre las columnas adyacentes a la celda
            const newRow = row + i; // Calcula la fila adyacente
            const newCol = col + j; // Calcula la columna adyacente
            // Verifica que la nueva posición esté dentro del tablero y que contenga una mina
            if (newRow >= 0 && newRow < settings.size &&
                newCol >= 0 && newCol < settings.size &&
                board[newRow][newCol].isMine) {
                count++; // Incrementa el contador si se encuentra una mina
            }
        }
    }
    
    return count; // Retorna el número total de minas adyacentes
}

// Función para renderizar (dibujar) el tablero en la página
function renderBoard() { // Función que genera los elementos visuales de cada celda en el DOM
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración de la dificultad actual
    boardElement.innerHTML = ''; // Limpia el contenido previo del tablero
    for (let row = 0; row < settings.size; row++) { // Recorre cada fila
        for (let col = 0; col < settings.size; col++) { // Recorre cada columna
            const cell = document.createElement('div'); // Crea un elemento div para representar una celda
            cell.className = 'cell'; // Asigna la clase "cell" al div
            cell.dataset.row = row; // Guarda el índice de la fila en un atributo de datos
            cell.dataset.col = col; // Guarda el índice de la columna en un atributo de datos
            
            // Eventos del mouse para la celda
            cell.addEventListener('click', () => revealCell(row, col)); // Al hacer clic, llama a la función para revelar la celda
            cell.addEventListener('contextmenu', (e) => { // Al hacer clic derecho, evita el menú contextual y alterna la bandera
                e.preventDefault(); // Previene el menú contextual del navegador
                toggleFlag(row, col); // Llama a la función para alternar la bandera en la celda
            });
            
            // Actualiza la apariencia de la celda según su estado (revelada, marcada, etc.)
            updateCellAppearance(cell, row, col);
            
            boardElement.appendChild(cell); // Añade la celda al contenedor del tablero
        }
    }
}

// Función para actualizar la apariencia visual de una celda
function updateCellAppearance(cell, row, col) { // Recibe el elemento celda y su posición en el tablero
    const currentCell = board[row][col]; // Obtiene los datos de la celda desde la matriz
    
    if (currentCell.isRevealed) { // Si la celda ha sido revelada
        cell.classList.add('revealed'); // Agrega la clase "revealed" a la celda
        if (currentCell.isMine) { // Si la celda contiene una mina
            cell.classList.add('mine'); // Agrega la clase "mine" para aplicar estilos específicos
        } else if (currentCell.adjacentMines > 0) { // Si tiene minas adyacentes
            cell.textContent = currentCell.adjacentMines; // Muestra el número de minas adyacentes
            cell.dataset.number = currentCell.adjacentMines; // Guarda el número en un atributo de datos para aplicar estilos
        }
    } else if (currentCell.isFlagged) { // Si la celda está marcada con bandera
        cell.classList.add('flagged'); // Agrega la clase "flagged"
    }
}

// Función para revelar una celda al hacer clic
function revealCell(row, col) { // Función que maneja la acción de revelar una celda
    // Si el juego ha terminado o la celda ya tiene bandera o ya fue revelada, no hace nada
    if (gameOver || board[row][col].isFlagged || board[row][col].isRevealed) return;
    
    // Manejar el primer clic para asegurar que la primera jugada no sea mina
    if (isFirstClick) {
        isFirstClick = false; // Marca que ya se realizó el primer clic
        placeMines(row, col); // Coloca las minas evitando la zona del primer clic
        calculateNumbers(); // Calcula los números adyacentes de cada celda
    }
    
    board[row][col].isRevealed = true; // Marca la celda como revelada
    
    if (board[row][col].isMine) { // Si la celda contiene una mina
        gameOver = true; // Se termina el juego
        revealAllMines(); // Revela todas las minas en el tablero
        clearInterval(timeInterval); // Detiene el temporizador
        lastGameWon = false; // Marca que el juego no fue ganado
        // Muestra el modal indicando "Game Over" y mensaje informativo
        showModal('¡Game Over!', `Has encontrado una mina.`);
        return; // Termina la función ya que se encontró una mina
    }
    
    // Si la celda no tiene minas adyacentes, se revelará de forma recursiva el área segura
    if (board[row][col].adjacentMines === 0) {
        revealAdjacentCells(row, col); // Llama a la función para revelar celdas adyacentes
    }
    
    renderBoard(); // Vuelve a renderizar el tablero para reflejar los cambios
    checkWin(); // Verifica si el jugador ha ganado después de revelar la celda
}

// Función para revelar celdas adyacentes de forma recursiva
function revealAdjacentCells(row, col) { // Función que revela las celdas en el área segura contigua a la celda actual
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración actual
    
    // Revisar todas las celdas adyacentes (incluyendo diagonales)
    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            const newRow = row + i; // Calcula la fila adyacente
            const newCol = col + j; // Calcula la columna adyacente
            
            // Verifica que la celda esté dentro de los límites del tablero
            if (newRow >= 0 && newRow < settings.size &&
                newCol >= 0 && newCol < settings.size) {
                const cell = board[newRow][newCol]; // Obtiene la celda adyacente
                // Solo revela si la celda no está ya revelada y no tiene bandera
                if (!cell.isRevealed && !cell.isFlagged) {
                    cell.isRevealed = true; // Revela la celda adyacente
                    // Si esta celda también es vacía (sin minas adyacentes), continúa revelando sus vecinas
                    if (cell.adjacentMines === 0) {
                        revealAdjacentCells(newRow, newCol); // Llamada recursiva
                    }
                }
            }
        }
    }
}

// Función para alternar la marca de bandera en una celda
function toggleFlag(row, col) { // Función que agrega o quita la bandera de una celda
    if (gameOver || board[row][col].isRevealed) return; // Si el juego terminó o la celda ya fue revelada, no realiza acción
    board[row][col].isFlagged = !board[row][col].isFlagged; // Cambia el estado de "flagged" de la celda
    // Actualiza la cantidad de minas restantes según si se ha marcado o desmarcado la celda
    minesLeft += board[row][col].isFlagged ? -1 : 1;
    mineCountElement.textContent = `💣 ${minesLeft}`; // Actualiza el contador de minas en el DOM
    renderBoard(); // Vuelve a renderizar el tablero para reflejar el cambio visual
}

// Función para revelar todas las minas al terminar el juego
function revealAllMines() { // Función que muestra todas las minas en el tablero
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración actual
    for (let row = 0; row < settings.size; row++) { // Itera por cada fila
        for (let col = 0; col < settings.size; col++) { // Itera por cada columna
            if (board[row][col].isMine) { // Si la celda contiene una mina
                board[row][col].isRevealed = true; // La marca como revelada
            }
        }
    }
    renderBoard(); // Vuelve a renderizar el tablero para mostrar las minas reveladas
}

// Función para verificar si el jugador ha ganado el juego
function checkWin() { // Función que evalúa si todas las celdas seguras han sido reveladas
    const settings = DIFFICULTY_SETTINGS[currentDifficulty]; // Obtiene la configuración actual
    let unrevealedSafeCells = false; // Bandera para detectar si existen celdas seguras aún no reveladas
    
    for (let row = 0; row < settings.size; row++) { // Itera por cada fila
        for (let col = 0; col < settings.size; col++) { // Itera por cada columna
            // Si encuentra una celda que no es mina y que no ha sido revelada...
            if (!board[row][col].isMine && !board[row][col].isRevealed) {
                unrevealedSafeCells = true; // Indica que aún existen celdas seguras sin revelar
                break; // Sale del ciclo interno
            }
        }
    }
    
    // Si no quedan celdas seguras sin revelar, el jugador gana
    if (!unrevealedSafeCells) {
        gameOver = true; // Marca que el juego ha terminado
        clearInterval(timeInterval); // Detiene el temporizador
        lastGameWon = true; // Marca que el juego fue ganado
        streak++; // Incrementa la racha de victorias
        streakElement.textContent = `🔥 ${streak}`; // Actualiza la racha en el DOM
        // Muestra el modal con mensaje de felicitación, tiempo transcurrido y la racha de victorias
        showModal('¡Felicitaciones!', 
            `¡Has ganado! Tiempo: ${timer} segundos\nRacha actual: ${streak} victorias.`);
    }
}
