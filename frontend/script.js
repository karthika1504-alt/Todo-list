
/* ===== TASKFLOW PREMIUM TASK CARDS ===== */

.task-list {
    display: grid;
    grid-template-columns: 1fr;
    gap: 14px;
}

.task {
    background: #fff;
    border: 1px solid #eee0fa;
    border-radius: 18px;
    padding: 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    transition: all .25s ease;
}

.task:hover {
    transform: translateY(-3px);
    border-color: #bd8af0;
    box-shadow: 0 10px 25px #792ee815;
}

.task h3 {
    color: #35105f;
    font-size: 15px;
    font-weight: 750;
    margin-bottom: 7px;
}

.task p {
    color: #9687a4;
    font-size: 12px;
    line-height: 1.7;
}

.task .created {
    color: #b0a3bb;
    font-size: 10px;
}

.status {
    display: inline-flex;
    border-radius: 30px;
    padding: 6px 13px;
    font-size: 10px;
    font-weight: 700;
}

.status.pending {
    background: #fff0d9;
    color: #bd761c;
}

.status.completed {
    background: #ead9ff;
    color: #7528c4;
}

.actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.actions button {
    border: none;
    border-radius: 25px;
    padding: 9px 15px;
    font-size: 11px;
    font-weight: 700;
    transition: .2s ease;
}

.actions button:hover {
    transform: translateY(-2px);
}

.done {
    background: #ead9ff;
    color: #7026bd;
}

.edit {
    background: #f1e6ff;
    color: #8037c8;
}

.delete {
    background: #ffe5eb;
    color: #d52e58;
}

.task.completed {
    background: #fdfbff;
}

.task.completed h3 {
    color: #a69bb0;
    text-decoration: line-through;
}

.empty {
    background: #faf6ff;
    border: 1px dashed #c99bea;
    border-radius: 20px;
    padding: 55px 15px;
}

.empty strong {
    color: #481276;
    font-size: 17px;
}

@media(max-width:680px) {
    .task {
        flex-direction: column;
        align-items: flex-start;
        padding: 17px;
    }

    .actions {
        width: 100%;
    }

    .actions button {
        flex: 1;
    }
}
