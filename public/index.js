const socket = io('ws://localhost:1706');

socket.on('connect', () => {
    console.log('connected');
})