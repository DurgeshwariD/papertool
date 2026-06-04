// Get the container div from the HTML
let container = document.getElementById('container');

// let numCanvas = 2;

// Global Variable
let numCanvas = 0;
let canvasImageIndexes = [];

const imageList = [
    // Use placeholder images for demo/testing
    'images/image1.jpg',
    'images/image2.jpg',
    'images/image3.jpg',
    'images/image4.jpg',
    'images/image5.jpg',
    'images/image6.jpg',
    'images/image7.jpg',
    'images/image8.jpg',
    'images/image9.jpg',
    'images/image10.jpg',
    'images/image11.jpg',
    'images/image12.jpg',
    'images/image13.jpg',
    'images/image14.jpg',
    'images/image15.jpg',
    'images/image16.jpg',
    'images/image17.jpg',
    'images/image18.jpg'
];


// Add toolbar div and layout buttons at the top
const toolbar = document.createElement('div');
toolbar.className = 'toolbar';

// Add Save and Load buttons
const saveBtn = document.createElement('button');
saveBtn.textContent = 'Save';
saveBtn.onclick = function () {
    for (let i = 0; i < numCanvas; i++) {
        saveAnnotationsToStorage(i, canvasImageIndexes[i]);
    }
    alert('Annotations saved to localStorage.');
};
toolbar.appendChild(saveBtn);

const loadBtn = document.createElement('button');
loadBtn.textContent = 'Load';
loadBtn.onclick = function () {
    for (let i = 0; i < numCanvas; i++) {
        loadAnnotationsFromStorage(i, canvasImageIndexes[i]);
    }
    alert('Annotations loaded from localStorage.');
};
toolbar.appendChild(loadBtn);

function createLayoutButton(label, rows, cols) {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.onclick = function () {
        setCanvasLayout(rows, cols);
        //   attachWheelListeners() ;
    };
    return btn;
}

toolbar.appendChild(createLayoutButton('1x1', 1, 1));
toolbar.appendChild(createLayoutButton('1x2', 1, 2));
toolbar.appendChild(createLayoutButton('2x2', 2, 2));
toolbar.appendChild(createLayoutButton('3x2', 3, 2));

document.body.insertBefore(toolbar, container);



// Function to set canvas layout
function setCanvasLayout(rows, cols) {
    while (container.firstChild) {
        container.removeChild(container.firstChild);
    }
    // When you create a new paper.Project(canvas), it gets added to paper.projects, but the index might not match the canvas order if old projects aren't cleared.

    paper.projects.length = 0;

    numCanvas = rows * cols;
    canvasImageIndexes = Array(numCanvas).fill(0);

    // Create new canvases and add to grid
    for (let i = 0; i < numCanvas; i++) {
        const canvas = document.createElement('canvas');
        canvas.className = 'canvas';
        canvas.width = container.offsetWidth / cols;
        canvas.height = container.offsetHeight / rows;
        container.appendChild(canvas);

        // Set up Paper.js for the canvas
        paper.setup(canvas);

        // Assign project index for annotation tracking
        canvas.setAttribute('projectindex', paper.project.index);

        // Load image and annotations
        rasterCreation(canvas, canvasImageIndexes[i]);
        loadAnnotationsFromStorage(paper.project.index, canvasImageIndexes[i]);

        // Attach scroll event
        canvas.addEventListener('wheel', handleCanvasScroll);

        canvas.addEventListener('dblclick' , () => {
            canvas.requestFullscreen();
        })

        
    }


}

// Common scroll event handler for all canvases
function handleCanvasScroll(event) {

    const canvas = event.currentTarget;
    const projectIndex = parseInt(canvas.getAttribute('projectindex'));
    paper.projects[projectIndex].activate();

    saveAnnotationsToStorage(projectIndex, canvasImageIndexes[projectIndex]);

    if (event.deltaY > 0) {
        canvasImageIndexes[projectIndex]++;
    } else {
        canvasImageIndexes[projectIndex]--;
    }
    canvasImageIndexes[projectIndex] = (canvasImageIndexes[projectIndex] + imageList.length) % imageList.length;

    // console.log(`img:${canvasImageIndexes[projectIndex]}`);


    rasterCreation(canvas, canvasImageIndexes[projectIndex]);
}

// Function to add an image (raster) to the canvas
function rasterCreation(canvas, imgIndex = 0) {
    const projectIndex = parseInt(canvas.getAttribute('projectindex'));
    paper.projects[projectIndex].activate();

    // paper.project.activeLayer.removeChildren();

    const raster = new paper.Raster(imageList[imgIndex]);
    raster.position = new paper.Point(canvas.width / 2, canvas.height / 2);
    raster.name = 'imageholder';
    raster.onLoad = function () {
        const scale = Math.min(canvas.width / raster.width, canvas.height / raster.height);
        raster.size = new paper.Size(raster.width * scale, raster.height * scale);

        // raster.scale(scale);

        loadAnnotationsFromStorage(projectIndex, canvasImageIndexes[projectIndex]);
    };
    raster.name = 'imageholder';
}

// function attachScrollAndClickEvents() {
//     for (let i = 0; i < numCanvas; i++) {
//         const canvas = container.children[i];
//         // Use the unified scroll handler
//         canvas.addEventListener('wheel', handleCanvasScroll);
//     }
// }


// Save annotations for a given canvas and image index
// canvasIndex --> canvas/project the annotations belong to.
// imageindex --> identifies which image is currently displayed on that canvas.
function saveAnnotationsToStorage(canvasIndex, imageIndex) {
    // Get the Paper.js project for the given canvas
    const project = paper.projects[canvasIndex];

    // Create an empty array to store annotation data
    const savedPaths = [];

    // Loop through all items drawn on the canvas
    project.activeLayer.children.forEach(item => {
        // Only save paths (lines/shapes) 
        if (item.className === 'Path') {
            // Collect important details about the path
            const pathInfo = {
                // Save each point in the path (each Segment converted as Object)
                // item.segments --> array
                // Each element in that array is a segment object
                // trabsform each seg into a new object with a point array
                segments: item.segments.map(seg => ({
                    point: [seg.point.x, seg.point.y]
                })),
                // Save the color of the path
                strokeColor: 'yellow',
                // Save the thickness of the path
                strokeWidth: 2,
                // Save whether the path is closed (looped)
                closed: item.closed

            };

            // console.log(`segments:${item.segments}`);

            // Add this path's info to the array
            savedPaths.push(pathInfo);
        }

    });

    // Save all path data to localStorage using a unique key
    const storageKey = `annotations-${canvasIndex}-${imageIndex}`;
    console.log(`canvas:${canvasIndex}`);
    console.log(`image:${imageIndex}`);

    // console.log(`storageKey:${storageKey}`);

    // setItem(key,value),
    // storageKey --> This key stored a data(canvasIndex,imageIndex);
    // JSON.stringfy --> it converts saved path object  or array into JSON.stringify

    localStorage.setItem(storageKey, JSON.stringify(savedPaths));
}


// Load annotations for a given canvas and image index
function loadAnnotationsFromStorage(canvasIndex, imageIndex) {
    const project = paper.projects[canvasIndex];
    project.activate();

    // Remove all Path (annotation) items before loading
    // It filters out all Path items (which represent annotations) 
    // project.activeLayer.children
    //     .filter(child => child.className === 'Path')
    //     .forEach(child => child.remove());

    // Fetch a JSON string from local Storage using a key 
    const storedAnnotations = localStorage.getItem(`annotations-${canvasIndex}-${imageIndex}`);

    // If annotations are found, the JSON string is parsed into an array of annotation objects.
    // Each annotation is used to create a new paper.Path with the same segments, stroke color, width, and closed/open status.
    if (storedAnnotations) {

        // JSON.parse () to covert text into javascript object
        const annotations = JSON.parse(storedAnnotations);
        annotations.forEach(annotation => {
            const path = new paper.Path({
                segments: annotation.segments,
                strokeColor: annotation.strokeColor,
                strokeWidth: annotation.strokeWidth,
                closed: annotation.closed
            });
        });
    }
}

// Clear all annotation data from localStorage on page load/refresh
window.addEventListener('load', function () {
    // Remove only annotation keys for this tool
    // Object.key --> extract all the keys (setItem)
    Object.keys(localStorage).forEach(key => {
        // If the key begins with string 'annotations'
        if (key.startsWith('annotations')) {
            localStorage.removeItem(key);
        }
    });
});

setCanvasLayout(1, 2);



// Set the default drawing tool to freehand
let currentTool = 'freehand';
let interactionMode = null;

// Listen for keyboard shortcuts to switch tools and zoom/pan mode
document.addEventListener('keydown', function (event) {


    switch (event.key.toLowerCase()) {
        case 'l':
            interactionMode = true;
            currentTool = 'line';
            console.log('Switched to Line tool');
            break;
        case 'r':
            interactionMode = true;
            currentTool = 'rectangle';
            console.log('Switched to Rectangle tool');
            break;
        case 'e':
            interactionMode = true;
            currentTool = 'ellipse';
            console.log('Switched to Ellipse tool');
            break;
        case 'f':
            interactionMode = true;
            currentTool = 'freehand';
            console.log('Switched to Freehand tool');
            break;
        case 'z':
            interactionMode = 'zoom';
            currentTool = null;
            isZooming = false;
            isPanning = false;
            console.log('Switched to Zooming');
            break;
        case 'p':
            interactionMode = 'pan';
            currentTool = null;
            isZooming = false;
            isPanning = false;
            console.log('Switched to Panning');
            break;
        case 'd':
            interactionMode = null;
            currentTool = 'delete';
            console.log('Switched to Delete');
            break;
        // case 'o':
        //     interactionMode='rotate';
        //     currentTool=null;
        //     isRotating=false;
        //     console.log('Switched to Rotate');
        //     break;
        // case 'v':
        //     interactionMode='flip';
        //     currentTool=null;
        //     isFlipping=false;
        //     console.log('Switched to Flip');
        //     break;


        // default:
        //     console.log('Invalid key pressed');
    }

    if (currentTool === 'delete' && event.key === 'Delete' && selectedPath) {
        selectedPath.remove();
        console.log('Annotation Deleted');
    }

});

// Set up Paper.js tool for handling mouse events
var tool = new paper.Tool();
var path; // Stores the current path being drawn
var selectedPath = null; // Stores the selected annotation (shape)
var previousItem = null; // Stores the previously hovered annotation
var selectedSegment = null; // Stores the selected segment (point) for resizing

var isMovingAnnotation = false; // True if moving an annotation
var moveStartPoint = null; // Where the mouse was pressed for moving
var moveStartPosition = null; // Where the annotation was before moving

let cornerSize = 5; // Size for detecting corners
let resizing = false; //if click the corner of the annotation, it will be resized
let corner = null;
let initialPoint = null;
let initialBounds = null;
let selectedRectangle = null;

let isZooming = false;
let isPanning = false;
var initialViewCenter = null;
var initialViewZoom = null;
var zoomStartY = null;
var lastMousePoint = null;

let isRotating = false;
let isFlipping = false;

// Helper function to check if a point is near another point
function isNear(point1, point2, size) {
    // here,get the distance between point1 to point2 (eg:5)
    // size -->threshold value (how far can the point1 be from point2)(eg:6),(5<6 =true ,it return)
    return point1.getDistance(point2) < size;

}

// Handle mouse down events 
tool.onMouseDown = function (event) {
    let projectIndex = event.event.target.getAttribute('projectindex');
    paper.projects[parseInt(projectIndex)].activate();

    // Check if mouse is over an annotation or segment
    let hitResult = paper.project.hitTest(event.point, {
        fill: true,
        stroke: true,
        segments: true,
        tolerance: 5
    });

    // Deselect any previously selected annotation
    if (selectedPath) {
        selectedPath.strokeColor = 'yellow';
        if (selectedPath.segments) {
            selectedPath.segments.forEach(seg => {
                seg.point.selected = false;
                seg.point.selectionColor = null;
            });
        }
        if (selectedPath.selected) selectedPath.selected = false;
    }
    selectedPath = null;
    selectedSegment = null;
    isMovingAnnotation = false;
    moveStartPoint = null;
    moveStartPosition = null;

    // If a segment (point) is clicked, prepare for resizing
    if (hitResult && hitResult.item) {
        if (hitResult.segment) {
            selectedPath = hitResult.item;
            selectedSegment = hitResult.segment;
            selectedPath.strokeColor = 'blue';
            selectedPath.selected = true;
            selectedPath.segments.forEach(seg => {
                seg.point.selected = true;
                console.log(`Seg Point:${seg.point}`);

            });


        } else if (hitResult.item.className === 'Path') {
            selectedPath = hitResult.item;
            selectedPath.strokeColor = 'blue';
            selectedPath.selected = true;
            selectedPath.segments.forEach(seg => {
                seg.point.selected = true;
            });
            isMovingAnnotation = true;
            moveStartPoint = event.point;
            moveStartPosition = selectedPath.position;
        }
    }

    let raster = paper.project.activeLayer.children.find(child => child.className === 'Raster');
    if (interactionMode === 'zoom' && raster && hitResult && hitResult.item === raster) {
        isZooming = true;
        zoomStartY = event.point.y;
        initialViewZoom = paper.view.zoom;
        return;
    }
    // Enable panning if in pan mode (anywhere on canvas)
    if (interactionMode === 'pan') {
        isPanning = true;
        lastMousePoint = event.point;
        initialViewCenter = paper.view.center;
        return;
    }

    // if(interactionMode === 'rotate'){
    //     isRotating=true;

    //     if(isRotating){
    //     var angle=90;
    //     paper.project.activeLayer.rotate(event.delta.x * angle); 
    //     console.log(event.delta.x);

    //    }

    // }
    // if(interactionMode==='flip'){
    //     if(event.delta.x>0 ){
    //         paper.project.activeLayer.scale(-1,1,paper.view.center);
    //           console.log(`x>0:${event.delta.x}`);
    //     }else if(event.delta.x<0){
    //         paper.project.activeLayer.scale(1,-1,paper.view.center);
    //            console.log(`x<0:${event.delta.x}`);
    //     }
    //     return;
    // }

    // Rectangle resize logic 
    if (hitResult.item && hitResult.item.className === 'Path') {
        selectedRectangle = hitResult.item;
        initialPoint = event.point;
        initialBounds = selectedRectangle.bounds;
        resizing = false;
        corner = null;

        // console.log(selectedRectangle);

        if (isNear(event.point, initialBounds.topLeft, cornerSize)) {
            corner = 'topLeft';
        } else if (isNear(event.point, initialBounds.topRight, cornerSize)) {
            corner = 'topRight';
        } else if (isNear(event.point, initialBounds.bottomLeft, cornerSize)) {
            corner = 'bottomLeft';
        } else if (isNear(event.point, initialBounds.bottomRight, cornerSize)) {
            corner = 'bottomRight';
        }

        if (corner) {
            resizing = true;
            console.log(`Resizing rectangle from corner: ${corner}`);
            return;
        }
    }


    // If not clicking on an annotation, start drawing a new one
    switch (currentTool) {
        case 'line':
            path = new paper.Path();
            StartPoint = event.point;
            line = new paper.Path.Line({
                from: StartPoint,
                to: StartPoint,
                strokeColor: 'yellow',
                strokeWidth: 2
            });
            break;
        case 'rectangle':
            StartPoint = event.point;
            rectangle = new paper.Path.Rectangle({
                from: StartPoint,
                to: StartPoint,
                strokeColor: 'yellow'
            });
            break;
        case 'ellipse':
            StartPoint = event.point;
            ellipse = new paper.Path.Ellipse({
                from: StartPoint,
                to: StartPoint,
                strokeColor: 'yellow'
            });
            break;
        case 'freehand':
            path = new paper.Path();
            path.add(event.point);
            path.strokeColor = 'yellow';
            break;

    }
};

// Handle mouse drag events 
tool.onMouseDrag = function (event) {
    if (isZooming) {

        // '1' --> ensure for scale starts from 1
        // event.point.y --> current Y-coordinate of the pointer
        // zoomStartY --> Zoom Interaction
        // (event.point.y - zoomStartY) --> how far the pointer has moved from the zoom start point
        // -0.01 --> converts the movement to a scale factor (zoom speed)

        paper.project.activeLayer.scale(1 + event.delta.y * 0.01);
        return;
    }

    if (isPanning) {

        // delta --> difference between the current position and last position of the pointer
        // let delta=event.point.subtract(lastMousePoint)
        // console.log(`EP:${event.point}`);
        // console.log(`LMP:${lastMousePoint}`);
        // console.log(`Panning : ${delta}`);
        // subtract the delta from the raster position(paper.view.center) of the view

        paper.project.activeLayer.translate(event.delta);
        return;
    }


    if (selectedSegment && currentTool === 'line') {
        selectedSegment.point = selectedSegment.point.add(event.delta);
        return;
    }

    if (resizing && selectedRectangle) {
        // delta is calculated but not used, because resizing is based on the mouse position (event.point)
        // and the fixed opposite corner, not the movement amount.
        // This is the standard approach for resizing rectangles and ellipses from a corner.
        // The new rectangle is always constructed from the fixed corner to the current mouse position.
        let newRect;
        if (corner === 'topLeft') {
            newRect = new paper.Rectangle(initialBounds.bottomRight, event.point);
            // console.log(`topLeft:${initialBounds.bottomRight}`);

        } else if (corner === 'topRight') {
            newRect = new paper.Rectangle(initialBounds.bottomLeft, event.point);
            // console.log(`topRight:${initialBounds.bottomLeft}`);

        } else if (corner === 'bottomLeft') {
            newRect = new paper.Rectangle(initialBounds.topRight, event.point);
            // console.log(`bottomLeft:${initialBounds.topRight}`);
        } else if (corner === 'bottomRight') {
            newRect = new paper.Rectangle(initialBounds.topLeft, event.point);
            // console.log(`bottomRight:${initialBounds.topLeft}`);
        }
        if (newRect) {
            selectedRectangle.segments[0].point = newRect.topLeft;
            selectedRectangle.segments[1].point = newRect.topRight;
            selectedRectangle.segments[2].point = newRect.bottomRight;
            selectedRectangle.segments[3].point = newRect.bottomLeft;
            // console.log(`topLeft:${newRect.topLeft}`);
            // console.log(`topRight:${newRect.topRight}`);
            // console.log(`bottomLeft:${newRect.bottomLeft}`);
            // console.log(`bottomRight:${newRect.bottomRight}`);
        }
        return;
    }

    if (isMovingAnnotation && selectedPath) {
        let moveDelta = event.point.subtract(moveStartPoint);
        selectedPath.position = moveStartPosition.add(moveDelta);
        return;
    }

    // Drawing new annotation
    switch (currentTool) {
        case 'line':
            line.remove()
            path = new paper.Path();
            EndPoint = event.point;
            line = new paper.Path.Line({
                from: StartPoint,
                to: EndPoint,
                strokeColor: 'yellow',
                strokeWidth: 2
            });
            break;
        case 'rectangle':
            rectangle.remove();
            EndPoint = event.point;
            rectangle = new paper.Path.Rectangle({
                from: StartPoint,
                to: EndPoint,
                strokeColor: 'yellow'
            });
            break;
        case 'ellipse':
            ellipse.remove();
            EndPoint = event.point;
            ellipse = new paper.Path.Ellipse({
                from: StartPoint,
                to: EndPoint,
                strokeColor: 'yellow'
            });
            ellipse.data = { isEllipse: true };
            break;
        case 'freehand':
            path.add(event.point);
            break;
    }
};

// Handle mouse up events 
tool.onMouseUp = function (event) {
    selectedSegment = null;
    isMovingAnnotation = false;
    moveStartPoint = null;
    moveStartPosition = null;

    resizing = false;
    corner = null;
    initialPoint = null;
    initialBounds = null;
    selectedRectangle = null;
    selectedEllipse = null;

    switch (currentTool) {
        case 'line':
            console.log('Line Finish');
            break;
        case 'rectangle':
            console.log('Rectangle Created');
            break;
        case 'ellipse':
            console.log('Ellipse Created');
            break;
        case 'freehand':
            console.log('Created');
            break;
    }
};

// Handle mouse move events (hover effect for annotations)
tool.onMouseMove = function (event) {
    let hitResult = paper.project.hitTest(event.point, {
        fill: true,
        stroke: true,
        segments: true,
        tolerance: 5
    });

    if (previousItem && (!hitResult || hitResult.item !== previousItem)) {
        if (!previousItem.selected) previousItem.strokeColor = 'yellow';
        previousItem = null;
    }

    if (hitResult && hitResult.item && hitResult.item.className === 'Path') {
        if (previousItem !== hitResult.item && !hitResult.item.selected) {
            hitResult.item.strokeColor = 'red';
            previousItem = hitResult.item;
        }
    }
};

// Rotate Button
const rotateBtn = document.createElement('button');
rotateBtn.textContent = 'Rotate';
isRotating = false;
rotateBtn.onclick = function () {
    // Toggles the isRotating flag. If it was false, it becomes true, and vice versa.
    isRotating = !isRotating;
    if (isRotating) {
        rotateBtn.style.backgroundColor = 'yellow';
    }
    tool.onMouseDown = function (event) {
        if (isRotating) {
            let projectIndex = parseInt(event.event.target.getAttribute('projectindex'));
            paper.projects[projectIndex].activate();
            paper.project.activeLayer.rotate(90);
        }
    }
}; toolbar.appendChild(rotateBtn);

// Flip Button
const flipBtn = document.createElement('button');
flipBtn.textContent = 'Vertical';
isFlipping = false;
flipBtn.onclick = function () {
    isFlipping = !isFlipping;
    if (isFlipping) {
        flipBtn.style.backgroundColor = 'yellow';
    }
    tool.onMouseDown = function (event) {
        if (isFlipping) {
            let projectIndex = parseInt(event.event.target.getAttribute('projectindex'));
            paper.projects[projectIndex].activate();

            // it flips vertically
            if (event.delta.x < 0) {
                paper.project.activeLayer.scale(1, -1);

                console.log(`x<0:${event.delta.x}`);
            }
        }
    }
}; toolbar.appendChild(flipBtn);

const flipBtn1 = document.createElement('button');
flipBtn1.textContent = 'Horizontal';
isFlipping = false;
flipBtn1.onclick = function () {
    isFlipping = !isFlipping;
    if (isFlipping) {
        flipBtn1.style.background = 'yellow';
    }
    tool.onMouseDown = function (event) {
        if (isFlipping) {
            let projectIndex = parseInt(event.event.target.getAttribute('projectindex'));
            paper.projects[projectIndex].activate();

            // it flips horizontally
            if (event.delta.x > 0) {
                paper.project.activeLayer.scale(-1, 1);

                console.log(`x>0:${event.delta.x}`);
            }
        }
    }
}; toolbar.appendChild(flipBtn1);

