// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bodyParser = require('body-parser');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(bodyParser.json());

// Rota para servir a página da recepção
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

/**
 * ENDPOINT DE WEBHOOK
 * É aqui que o Banco/PSP (PagBank, OpenPix, Woovi) enviará o POST
 * quando o Pix for confirmado.
 */
app.post('/webhook-pix', (req, res) => {
    const data = req.body;

    // Lógica de extração baseada nos payloads de mercado [1][6]
    // Verificamos se o evento é de confirmação de movimento/pagamento
    const isConfirmed = data.event === 'OPENPIX:MOVEMENT_CONFIRMED' || 
                       (data.payment && data.payment.status === 'CONFIRMED') ||
                       (data.payment_method && data.payment_method.type === 'PIX');

    if (isConfirmed) {
        const valor = data.payment?.value || data.transaction?.value || "Não informado";
        const txid = data.transaction?.endToEndId || data.payment?.correlationID || "N/A";

        console.log(`✅ Pix Confirmado! Valor: ${valor} | ID: ${txid}`);

        // DISPARA O ALERTA PARA O FRONTEND EM TEMPO REAL
        io.emit('pix_confirmado', {
            valor: valor,
            txid: txid,
            status: 'Pago'
        });
    }

    // O banco exige um status 200 ou 204 para saber que você recebeu a notificação
    res.status(200).send('OK');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`🔗 URL do Webhook para configurar no banco: http://seu-ip-ou-dominio:${PORT}/webhook-pix`);
});
