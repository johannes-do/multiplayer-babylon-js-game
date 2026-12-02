import { RouterService } from "./router.service";

import { CONFIG } from "./../../config";
 
export namespace SocketService { 

    let socket: WebSocket;
    let idCounter: number = 0;
    let sendCallbacks: { [id: string]: Function; } = {};

    export function init() {
        socket = new WebSocket(CONFIG.server_endpoint);
        socket.onmessage = handleMessage;
        return socket;
    }

    function createMsgID(): string {
        idCounter++;
        // Buffer of 10 mio messages
        if (idCounter > 9999999) {
            idCounter = 0;
        }
        return "client_" + idCounter.toString();
    }

    export function send(type: string, msg: any = "", callback: Function = () => { }): void {
        let id = createMsgID();
        sendCallbacks[id] = callback;
        let json = JSON.stringify({ 
            type, 
            msg, 
            id, 
            origin: "client" 
        });
        if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(json);
        } else {
            console.warn("[SocketService] Cannot send message, socket is not open:", type);
        }
    }

    function handleMessage(e) {
        let data: any;
        try {
            data = JSON.parse(e.data);
        } catch (err) {
            console.error("[SocketService] Failed to parse message JSON:", err);
            return;
        }
        
        if(data && data.origin === "client" && sendCallbacks[data.id] !== undefined){
            const cb = sendCallbacks[data.id];
            delete sendCallbacks[data.id];
            cb(data);
        }
        else if (data) {
            RouterService.routeMessages(data);
        }
        
    }
}