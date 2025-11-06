package org.sim.drone;

import org.jboss.logging.Logger;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.DeserializationFeature;

import io.quarkus.websockets.next.OnClose;
import io.quarkus.websockets.next.OnOpen;
import io.quarkus.websockets.next.OnTextMessage;
import io.quarkus.websockets.next.WebSocket;
import io.quarkus.websockets.next.WebSocketConnection;
import jakarta.inject.Inject;

@WebSocket(path = "/chat/{room}")
public class ChatWS {
    private static final Logger LOG = Logger.getLogger(ChatWS.class);

    // use a shared ObjectMapper to parse incoming JSON payloads (records are supported by Jackson)
    private static final ObjectMapper MAPPER = new ObjectMapper()
            .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    @Inject
    WebSocketConnection connection;

    @OnOpen(broadcast = true)
    public String onOpen() {
        return "ptII user has joimed the room";
    }

    @OnClose()
    public void onClose() {
        String leave =  "ptII user has left the room";
        connection.broadcast().sendTextAndAwait(leave);
    }   

    @OnTextMessage(broadcast = true)
    public Message onMessage(String payload) {
        try {
            Message message = MAPPER.readValue(payload, Message.class);
            LOG.info("Received: " + message);
            return message;
        } catch (Exception e) {
            LOG.errorf(e, "Failed to parse incoming websocket payload: %s", payload);
            // ignore malformed messages
            return null;
        }
    }

}
